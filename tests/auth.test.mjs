import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import ts from 'typescript';
import { QueryClient, QueryCache } from '@tanstack/react-query';
import { AxiosError } from 'axios';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const loadDependency = createRequire(import.meta.url);

// Load the small, framework-independent TS modules with the project's compiler.
// No browser, test framework, or additional dependencies are required.
const modules = new Map();
function load(relativePath) {
  const filename = path.resolve(projectRoot, relativePath);
  if (modules.has(filename)) return modules.get(filename);
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  const localModule = { exports: {} };
  const localRequire = (specifier) =>
    specifier.startsWith('@/')
      ? load(`src/${specifier.slice(2)}.ts`)
      : loadDependency(specifier);
  new Function('require', 'module', 'exports', source)(
    localRequire,
    localModule,
    localModule.exports,
  );
  modules.set(filename, localModule.exports);
  return localModule.exports;
}

const { loginSchema } = load('src/validations/auth.ts');
const { ApiError, isUnauthorized, normalizeApiError } = load(
  'src/lib/api-error.ts',
);
const { setSession, recheckSession, sessionRevision } = load(
  'src/lib/auth-cache.ts',
);
const { AUTH_QUERY_KEY, AUTH_ENDPOINTS } = load('src/constants/auth.ts');

const admin = {
  id: 'test-admin',
  email: 'admin@example.com',
  status: 'active',
};

test('login validates both fields and preserves password whitespace', () => {
  const result = loginSchema.validate({
    email: ' ADMIN@EXAMPLE.COM ',
    password: ' password ',
  });
  assert.equal(result.error, undefined);
  assert.deepEqual(result.value, {
    email: 'admin@example.com',
    password: ' password ',
  });
  for (const input of [
    { email: '', password: '' },
    { email: 'not-an-email', password: 'abcdefgh' },
    { email: 'admin@example.com', password: 'short' },
    { email: 'admin@example.com', password: 'x'.repeat(129) },
  ])
    assert.ok(loginSchema.validate(input).error);
  assert.equal(
    loginSchema.validate({ email: '', password: '' }, { abortEarly: false })
      .error.details.length,
    2,
  );
});

test('only HTTP 401 denotes an expired/unauthorized session', () => {
  assert.equal(isUnauthorized(new ApiError('Unauthorized', 401)), true);
  for (const status of [null, 400, 403, 404, 429, 500]) {
    assert.equal(isUnauthorized(new ApiError('Failure', status)), false);
  }
});

test('API normalization distinguishes network/server errors from backend rejection', () => {
  const network = normalizeApiError(
    new AxiosError('Network Error', 'ERR_NETWORK'),
  );
  assert.equal(network.status, null);
  assert.match(network.message, /Unable to connect/);
  const timeout = normalizeApiError(new AxiosError('Timeout', 'ECONNABORTED'));
  assert.match(timeout.message, /timed out/);
  const response = (status, data) => ({
    status,
    data,
    statusText: '',
    headers: {},
    config: {},
  });
  const rejected = normalizeApiError(
    new AxiosError(
      'Rejected',
      '',
      undefined,
      undefined,
      response(401, { message: 'Password is not valid' }),
    ),
  );
  assert.equal(rejected.message, 'Password is not valid');
  const server = normalizeApiError(
    new AxiosError(
      'Failed',
      '',
      undefined,
      undefined,
      response(500, { message: 'Internal details' }),
    ),
  );
  assert.match(server.message, /temporarily unavailable/);
});

test('logout/session expiration removes private caches and cancels stale reads', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  client.setQueryData(AUTH_QUERY_KEY, admin);
  client.setQueryData(['private-data'], { secret: 'test-only' });
  const oldRequest = client
    .fetchQuery({
      queryKey: ['slow-private'],
      queryFn: ({ signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () =>
            reject(new Error('Cancelled')),
          );
        }),
    })
    .catch(() => undefined);
  client.getMutationCache().build(client, { mutationKey: ['test'] });
  setSession(client, null);
  await oldRequest;
  assert.equal(client.getQueryData(AUTH_QUERY_KEY), null);
  assert.equal(client.getQueryData(['private-data']), undefined);
  assert.equal(
    client.getQueryCache().find({ queryKey: ['slow-private'] }),
    undefined,
  );
  assert.equal(client.getMutationCache().getAll().length, 0);
  client.clear();
});

test('successful authentication replaces identity and drops previous private data', () => {
  const client = new QueryClient();
  client.setQueryData(['private-data'], 'old identity');
  setSession(client, admin);
  assert.deepEqual(client.getQueryData(AUTH_QUERY_KEY), admin);
  assert.equal(client.getQueryData(['private-data']), undefined);
  client.clear();
});

test('auth endpoints match the inspected backend route mounts', () => {
  assert.deepEqual(AUTH_ENDPOINTS, {
    login: '/auth/login',
    profile: '/account/profile',
    logout: '/account/logout',
  });
});

test('unknown session verification is deduplicated and fresh verified data is reused', async () => {
  const client = new QueryClient();
  let requests = 0;
  const options = {
    queryKey: AUTH_QUERY_KEY,
    queryFn: async () => {
      requests++;
      return admin;
    },
    staleTime: 300_000,
  };
  await Promise.all([client.fetchQuery(options), client.fetchQuery(options)]);
  await client.fetchQuery(options);
  assert.equal(requests, 1);
  client.clear();
});

test('unauthorized verification resolves the cache to signed out', async () => {
  const client = new QueryClient({
    queryCache: new QueryCache({
      onError: () => setSession(client, null, false),
    }),
  });
  await client
    .fetchQuery({
      queryKey: AUTH_QUERY_KEY,
      queryFn: async () => {
        throw new ApiError('Unauthorized', 401);
      },
      retry: false,
    })
    .catch(() => undefined);
  assert.equal(client.getQueryData(AUTH_QUERY_KEY), null);
  assert.equal(client.getQueryState(AUTH_QUERY_KEY).status, 'success');
  client.clear();
});

test('cross-tab recheck discards identity and private caches and advances session revision', () => {
  const client = new QueryClient();
  setSession(client, admin, false);
  client.setQueryData(['transactions'], ['private']);
  const previous = sessionRevision(client);
  recheckSession(client);
  assert.equal(client.getQueryData(AUTH_QUERY_KEY), undefined);
  assert.equal(client.getQueryData(['transactions']), undefined);
  assert.ok(sessionRevision(client) > previous);
  client.clear();
});
