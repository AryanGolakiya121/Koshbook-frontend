import type { QueryClient } from '@tanstack/react-query';
import { AUTH_QUERY_KEY } from '@/constants/auth';
import type { Admin } from '@/types/auth';

export const SESSION_EVENT_KEY = 'koshbook:session-change';
const revisions = new WeakMap<QueryClient, number>();
export function sessionRevision(client: QueryClient): number {
  return revisions.get(client) ?? 0;
}
export function advanceSession(client: QueryClient): number {
  const revision = sessionRevision(client) + 1;
  revisions.set(client, revision);
  void client.cancelQueries({ queryKey: AUTH_QUERY_KEY, exact: true });
  return revision;
}
function clearPrivateData(client: QueryClient) {
  void client.cancelQueries();
  client.removeQueries({ predicate: (query) => query.queryKey[0] !== 'auth' });
  client.getMutationCache().clear();
}
export function publishSessionChange(kind: 'changed' | 'ended'): void {
  if (typeof window === 'undefined') return;
  // A notification only: never persist tokens, profiles or trusted login flags.
  try {
    const event = { kind, nonce: crypto.randomUUID() };
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(SESSION_EVENT_KEY);
      channel.postMessage(event);
      channel.close();
    } else {
      localStorage.setItem(SESSION_EVENT_KEY, JSON.stringify(event));
      localStorage.removeItem(SESSION_EVENT_KEY);
    }
  } catch {
    /* Storage can be restricted; focus/reconnect verification still applies. */
  }
}
export function setSession(
  client: QueryClient,
  admin: Admin | null,
  notify = true,
): void {
  advanceSession(client);
  clearPrivateData(client);
  client.setQueryData<Admin | null>(AUTH_QUERY_KEY, admin);
  if (notify) publishSessionChange(admin ? 'changed' : 'ended');
}
export function recheckSession(client: QueryClient): void {
  advanceSession(client);
  clearPrivateData(client);
  // Unknown identity must be verified before either guard renders its children.
  void client.resetQueries({ queryKey: AUTH_QUERY_KEY, exact: true });
}
