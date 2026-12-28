# Operations dashboard

A small admin dashboard for a service request platform. Operations staff can monitor requests, watch provider locations live, and cancel pending requests. The API, data and live events are all local mocks, so nothing else needs to be running.

Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, TanStack Query, TanStack Table 9, Radix UI and Leaflet.

## Run it

Requires Node.js 24.15 or newer (22.22.2 or newer also works within version 22).

```bash
npm install
npm run dev
```

Open <http://localhost:3000> and sign in with a seeded test account:

| Role | Email | Password |
| --- | --- | --- |
| Operations Admin | `admin@example.test` | `admin-demo-2026` |
| Read-only Viewer | `viewer@example.test` | `viewer-demo-2026` |

Data is held in memory: restarting the server restores the seed. Optional settings are in [.env.example](.env.example).

The street map uses free OpenStreetMap tiles, which need internet access. Without it, markers and coordinates still work.

## Test it

```bash
npm run lint
npm run typecheck
npm test                          # unit, API and component tests (Vitest)
npx playwright install chromium   # once
npm run test:e2e                  # production build, then browser tests (Playwright)
```

To use an installed Chrome instead of downloading Chromium, set `PLAYWRIGHT_CHANNEL=chrome`.

| Requirement | Where it is tested |
| --- | --- |
| Filtering, pagination, error recovery | `tests/unit/dashboard.test.tsx`, `tests/e2e/requests.spec.ts` |
| Admin cancellation; unauthorized and invalid cancellation | `tests/unit/api.test.ts`, `tests/unit/dashboard.test.tsx`, `tests/e2e/requests.spec.ts` |
| Duplicate and outdated events do not overwrite newer state | `tests/unit/realtime.test.ts`, `tests/unit/dashboard.test.tsx`, `tests/e2e/live.spec.ts` |
| Sign in, view a request, cancel it | `tests/e2e/requests.spec.ts` |
| Reconnection and resynchronisation | `tests/unit/realtime.test.ts`, `tests/e2e/live.spec.ts` |
| Accessibility (axe) and mobile overflow | `tests/e2e/live.spec.ts` |

## Things to try

- **Stale location:** Mei Lin Zhou's tracker (PRV-03) goes silent for about 40 seconds of every 90. After 15 seconds without an update, the marker turns dashed and the row says "Stale location".
- **Reconnection:** choose **Pause updates** on the Live operations page, wait, then resume. The page catches up from the API.
- **Lost connection:** stop the server while the page is open. The header shows "Reconnecting", then recovers when the server returns. Sessions are in memory too, so you will be asked to sign in again.
- **Expired session:** start with `SESSION_TTL_SECONDS=20`. After signing in again you return to the page you were on.
- **Ignored events:** the simulator deliberately re-sends some events twice or late. The counter under the map shows how many were ignored.

## API

All routes are under `/api` and, except login and logout, need a session.

| Method | Path | Success | Errors |
| --- | --- | --- | --- |
| POST | `/auth/login` | 200 user, sets cookie | 400, 401, 403 |
| GET | `/auth/me` | 200 user, session expiry | 401 |
| POST | `/auth/logout` | 204 | 403 |
| GET | `/requests` | 200 page of requests, page metadata | 400, 401 |
| GET | `/requests/summary` | 200 count per status | 401 |
| GET | `/requests/:id` | 200 request | 401, 404 |
| POST | `/requests/:id/cancel` | 200 cancelled request | 401, 403, 404, 409 |
| GET | `/providers` | 200 providers, server time | 401 |
| GET | `/events` | 200 event stream | 401 |

`GET /requests` accepts `search`, `status`, `sort` (`id`, `customer`, `provider`, `status`, `createdAt`, `updatedAt`), `order`, `page` and `pageSize`. Errors look like `{ "error": { "code": "not_pending", "message": "…" } }`.

`/api/test-controls` lets the browser tests drive the simulator. It answers 404 unless the server runs with `E2E_TEST_CONTROLS=1`.

## How it works

```
src/
  app/          pages and /api route handlers
  components/   screens and UI pieces
  hooks/        TanStack Query hooks, URL state
  lib/          shared contracts, API client, realtime logic (no React)
  server/       store, sessions, simulator, request guards (server only)
tests/          unit/ (Vitest) and e2e/ (Playwright)
```

**One source of truth.** API handlers and the simulator write through the same `OperationsStore`. Every write increases a sequence number, stamps it on the entity as `version`, and emits an event. The REST data and the live data therefore cannot drift apart.

**Event ordering.** The client's `EventLedger` remembers the newest version it has seen of each entity. It drops events with a known ID or an older sequence number. It also checks API responses, so a slow response cannot undo a newer event that arrived while it was in flight.

**Transport.** Live updates use Server-Sent Events. Data flows only from server to client, and SSE works in a plain route handler with the normal session cookie. The client handles backoff itself, treats 15 seconds of silence as a lost connection, and refetches everything whenever a stream opens.

**Lists after a live change.** A visible row updates immediately. The list and counts are then refetched, because only the API knows whether the row still matches the filter, sort and page.

**Table state in the URL.** Search, status, sort and page survive a reload and can be shared as a link.

### Limits

- State lives in one Node.js process. It will not work across several instances or on serverless hosting without a shared database and message broker.
- The simulator stops creating requests at 250. It always leaves at least four pending, so there is something to cancel.

## Security

What this project does:

- **Permissions are enforced by the API.** `requireSession(request, "admin")` guards the cancel route. Hiding the button from viewers is only a convenience. Tests call the API directly as a viewer and expect 403.
- **Sessions are server-side.** The cookie holds a random 256-bit ID and is `HttpOnly` and `SameSite=Lax`, plus `Secure` over HTTPS. Client code never sees it.
- **Cross-origin writes are refused.** State-changing routes compare `Origin` with `Host`.
- **No secrets reach the browser.** Credentials are checked against scrypt hashes in modules marked `server-only`, so importing one from client code breaks the build. The passwords above are for local testing only.
- **Smaller protections:** redirects after sign-in stay on this site, API responses are not cached, input is validated with Zod, and security headers include a Content Security Policy.

What production would need:

### Session cookies

- Name the cookie `__Host-session` and always set `Secure`, `HttpOnly`, `SameSite=Lax`, `Path=/` and no `Domain`.
- Delegate sign-in to the company identity provider (OIDC with PKCE, and MFA for admins) instead of storing passwords.
- Keep sessions in a shared store such as Redis, storing only a hash of the ID. Use both an idle and an absolute timeout. Issue a new ID at sign-in and on any role change, and support revoking all of a user's sessions.
- Rate-limit sign-in by account and by address, and log failures.

### CSRF

- Keep `SameSite` and the `Origin` check, and compare against a configured list of allowed origins rather than the `Host` header, which a proxy may rewrite.
- Add a per-session synchronizer token, sent in a custom header and compared in constant time on every write. This covers cases `SameSite` does not, such as a compromised sibling subdomain.
- Never change state on GET, and do not enable credentialed CORS for other origins.

### Backend authorization

- The service that owns the data must check permissions itself on every call, and not rely on the Next.js layer. Next.js would pass on a short-lived, audience-restricted token for the user.
- Deny by default, and check named permissions such as `requests:cancel` rather than role names. Also check access to the specific record (region or tenant), answering 404 when its existence should stay hidden.
- Make the status change atomic in the database, for example `UPDATE … WHERE id = ? AND status = 'pending'`, and return 409 when no row changes. Accept an idempotency key so a retried cancellation is safe.
- Record who cancelled what and when in an append-only audit log.
- Apply the same checks to the live stream: only send events the user may see, and close it when the session ends. This project already closes streams of ended sessions within five seconds.

### Content Security Policy

The policy here allows inline scripts because Next.js inlines its bootstrap code. Production should use per-request nonces instead.
