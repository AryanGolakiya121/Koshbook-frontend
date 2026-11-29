# Koshbook Frontend

Independent admin frontend built with Next.js App Router, TypeScript, Tailwind CSS,
and shadcn/ui primitives. Phase 2 includes cookie-based login, profile verification,
a protected dashboard, logout, light/dark themes, and notifications. Phase 3 adds
the responsive dashboard shell and navigation.
Phase 4.1 adds read-only transaction listing. There are no transaction mutation,
banking, reporting, or dashboard-chart features.

## Development

Use Node.js 24 LTS (see `.nvmrc`) and npm.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. Set `NEXT_BACKEND_API_URL` to the API base URL including
`/api/v1`, for example `http://localhost:4100/api/v1`. Joi validates this variable
when Next.js starts or builds. Public variables are embedded at build time; never
put secrets in them, and rebuild after changing the deployment API URL.

The backend must allow the frontend origin with credentialed CORS. Its HTTP-only
cookie uses `SameSite=Strict`, so frontend and API must use compatible same-site
hosts (use `localhost` consistently in development). Production cookies are named
`__Host-finance_session` and require HTTPS; development uses `finance_session`.
The browser handles both automatically. The frontend never reads or stores tokens.

## Backend contract

The existing backend source mounts profile and logout under **account**, despite
the Phase 2 brief listing `/auth/profile` and `/auth/logout`. The implemented paths
in `src/constants/auth.ts` match the actual running backend:

| Method | Path relative to API base | Request / response data                                  |
| ------ | ------------------------- | -------------------------------------------------------- |
| POST   | `/auth/login`             | `{ email, password }`; sets session cookie               |
| GET    | `/account/profile`        | `data: { id, email, status }`                            |
| POST   | `/account/logout`         | No body; clears cookie and revokes session; `data: null` |

Success envelopes are `{ success: true, message, data }`. Errors expose
`{ success: false, message, errors, requestId }`. The login response includes an
access token; it is deliberately discarded. Email is normalized to lowercase;
passwords must have 8–128 characters and are never trimmed.

## Session behavior

- `/` redirects to `/dashboard`; its route group requires profile verification.
- The login page verifies the existing session before showing the form and redirects
  authenticated users to `/dashboard`.
- Identity lives only in the Query cache. Reloading restores it through the profile
  endpoint. Newly mounted guards verify the session again.
- Active sessions are rechecked on window focus, reconnect, and every 60 seconds.
  Requests are cancellable so old profile responses cannot restore a cleared session.
- HTTP 401 ends the session and clears cached identity, private queries, and mutations.
  Login rejection stays on the form. Network, timeout, and server failures show an
  error/retry state rather than treating the user as signed out.
- Logout clears local state only after the backend succeeds or confirms the session
  is already invalid. Network failures do not pretend the HTTP-only cookie was cleared.
- The client guard prevents UI disclosure; backend authorization remains authoritative
  for every protected endpoint. No frontend middleware trusts cookie presence alone.

## Structure

- `src/app`: server-rendered route shells, protected route group, root layout/styles.
- `src/components/auth`: login form and session guard.
- `src/components/dashboard`: dashboard shell, sidebar, and admin profile menu.
- `src/components/ui`: native button and input primitives adapted from shadcn/ui.
- `src/services/auth.ts`: backend authentication requests.
- `src/hooks/use-auth.ts`: TanStack Query profile, login, and logout hooks.
- `src/providers/app-provider.tsx`: Query, theme, toast, and centralized 401 handling.
- `src/lib`: Axios instance, normalized API errors, session cache helpers, environment.
- `src/constants`, `src/types`, `src/validations`: endpoints, contracts, and Joi schemas.
- `src/utils`: reserved for framework-independent utilities.

Use kebab-case filenames, PascalCase components/types, camelCase functions, and
UPPER_SNAKE_CASE constants. Keep imports under `@/`; environment configuration uses
relative imports so Next.js can load it outside the application bundler.

## Verification

```sh
npm test
npm run lint
npx tsc --noEmit
npm run format:check
npm run build
```

The dependency-free Node test suite covers Joi validation, error classification,
cache clearing, identity replacement, and cancellation of stale requests. It uses
the already installed TypeScript compiler to load application modules.

Live local API checks passed for unsuccessful/successful login, credentialed CORS,
HTTP-only cookie issuance, repeated profile reads, invalid sessions, logout, and
rejection of a revoked cookie. No backend files were changed.

Browser automation was unavailable during implementation. Still verify in a browser:

1. At mobile, tablet, and desktop widths, inspect light/dark themes and overflow.
2. Submit empty/invalid fields, toggle password visibility, and use keyboard navigation.
3. Sign in, refresh `/dashboard`, and visit `/login` while authenticated.
4. Sign out and revisit `/dashboard`; it must return to login without admin content.
5. Let a session expire, then focus the page; verify the sign-in redirect.
6. Stop/disconnect the API temporarily; verify an error/retry state, not a redirect loop.
7. Check the browser console for runtime or hydration errors.

Dependencies are pinned. ESLint 9 remains pinned because the installed Next.js lint
plugins do not support ESLint 10; npm marks that major as unsupported. Upgrade once
compatible plugins are available, without forcing peer dependency overrides.

## Dashboard layout (Phase 3)

The existing protected route group wraps its pages in `DashboardShell`. At desktop
widths (1024px and above), the sidebar toggles between expanded and icon-only
states. Smaller screens use a modal navigation drawer with focus trapping, Escape
and outside-click dismissal, and focus restoration. Resizing an open drawer to
desktop closes it. The header remains fixed while the page content and sidebar
scroll independently.

Navigation is defined in `src/constants/navigation.ts`. Dashboard and Transactions are active; the remaining five modules are disabled
and labelled Upcoming, with no placeholder routes.
Breadcrumbs derive from the current pathname. The profile menu subscribes to the
existing profile cache and reuses the existing logout hook. No authentication or
backend behavior was changed, and no financial data or calculations were added.

Added dependencies are limited to Radix Dialog and Dropdown Menu, used by the
shadcn-style sheet and dropdown primitives for accessible interaction behavior.

Phase 3 checks passed: build, lint, TypeScript, existing auth tests, and server-render
checks for both sidebar variants, disabled navigation, active route labels, and the
dashboard empty state. Browser access was unavailable, so interactive verification
remains pending: collapse/expand; drawer open/close and breakpoint resizing; keyboard
focus; light/dark appearance; profile menu/logout; protected-route redirects; and
overflow at mobile, tablet, laptop, and desktop sizes.

## Transaction listing (Phase 4.1)

The protected `/transactions` page uses the backend's actual
`POST /api/v1/transaction/list` endpoint (singular), sharing the existing Axios
instance, cookies, Query provider, and centralized errors/session handling. Requests
send only `page`, `limit`, `sortBy`, and `sortOrder`. Pagination metadata comes from
`data.currentPage`, `limit`, `totalCount`, and `totalPages`; rows come from
`data.transactions`. Backend totals are not displayed or calculated in the client.

The table uses the installed TanStack Table v9 API with manual sorting/pagination.
Page sizes are 10, 25, 50, and 100. Only date, party, firm, and amount are sortable.
Bank-name sorting is intentionally disabled because the backend sorts before its
bank lookup. Matched, locked, and type are also not sortable. Previous rows
remain visible during pagination, with their own response range and an updating
label; controls pause during requests. Refresh, error/retry, skeleton and empty
states are included.

Dates retain the serialized calendar day and display as DD-MM-YYYY without local
timezone conversion. Amounts use exact decimal strings and BigInt integer grouping,
including Decimal128 exponent notation, without converting the monetary value to
a JavaScript Number. At least two fraction digits are displayed; any additional
nonzero precision is preserved rather than silently rounded. Type labels and colours use the API’s `Credit`/`Debit` field directly.
Amounts are formatted as supplied without adding a plus sign or inferring a debit. Nonfinite/malformed monetary values show Unavailable.

Notes use the existing `description` field under the party, omitted when blank.
Keyboard-focusable Radix tooltips show full notes and read-only lock status. Missing
firm or bank data is shown as a dash. The table scrolls within its own container
with sticky headers; status colours have light and dark variants.

### Backend discrepancies requiring follow-up (backend unchanged)

- **Transaction type:** the existing positive amount plus `type` contract is used
  directly. No signed-amount migration or backend type changes are required.
- **List validation:** `transactionFilterValidator` exists but is not attached to
  the list route. Attach it after aligning its filter types with the controller;
  enforce page bounds, size limits, and the supported sorting whitelist server-side.
  The frontend uses the declared 100-row maximum.
- **Firm persistence:** the schema supports firm, but creation omits it and updating
  it is commented out. Save it in those handlers if firm names should be available.
- **Notes:** already supported through description; no new note field is necessary.

### Phase 4.1 verification

Live checks passed against eight existing records: authentication, Decimal128 and
joined-bank response shapes, all four page sizes, and all supported sort fields in
both directions. No transactions were created or modified. Eight records do not
span multiple supported pages, so multi-page live traversal remains unverified.
Tests cover 34-digit monetary precision, signs, zero, exponent notation, invalid
amounts, and date formatting across timezones. Browser interaction and visual checks
for responsive layout, tooltips, and light/dark appearance remain pending because
browser access is unavailable.
