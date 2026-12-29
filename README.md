# EOMS: operations dashboard

An admin dashboard for a service request platform. Staff can view and search requests, cancel pending ones, and track providers on a live map.

The API, the data and the live updates are mocked inside the Next.js app, so there is nothing else to run. The map streets load from the internet.

**Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, TanStack Query, TanStack Table, axios, Zod, Radix UI, Recharts, MapLibre, Vitest, Playwright.

## Setup

Requires Node.js 24.15+ (or 22.22.2+).

```bash
npm install
npm run dev
```

Open <http://localhost:3000> and sign in with a test account:

| Role | Email | Password |
| --- | --- | --- |
| Operations Admin | `admin@example.test` | `admin-demo-2026` |
| Read-only Viewer | `viewer@example.test` | `viewer-demo-2026` |

For a production build:

```bash
npm run build
npm start
```

### Docker

```bash
docker compose up --build
```

This builds a production image on Alpine and serves it on <http://localhost:3000>. To use another port, set `PORT`.

### Environment variables

None are needed locally. To change one, copy [.env.example](.env.example) to `.env.local`, or to `.env` for Docker.

| Variable | Default | Use |
| --- | --- | --- |
| `SESSION_SECRET` | random on each start | Signs session cookies. Set it in production. |
| `SITE_URL` | `http://localhost:3000` | Public URL. Set it in production, before the build. |
| `SESSION_TTL_SECONDS` | `1800` | Session length |
| `API_LATENCY_MS` | `250` | Artificial API delay |
| `SIMULATOR` | `on` | `off` stops the live updates |

## Tests

```bash
npm run lint
npm run typecheck
npm test                          # unit, API and component tests
npx playwright install chromium   # once
npm run test:e2e                  # builds the app, then runs the browser tests
```

Set `PLAYWRIGHT_CHANNEL=chrome` to use an installed Chrome instead of downloading Chromium. GitHub Actions runs all of these on every push to `main` and every pull request.

| Requirement | Tests |
| --- | --- |
| Filtering, pagination and error recovery | `tests/unit/requests.test.tsx`, `tests/e2e/requests.spec.ts` |
| Cancelling, and refusing to cancel | `tests/unit/api.test.ts`, `tests/unit/requests.test.tsx`, `tests/e2e/requests.spec.ts` |
| Duplicate and outdated events | `tests/unit/realtime.test.ts`, `tests/e2e/live.spec.ts` |
| Sign in, open a request, cancel it | `tests/e2e/requests.spec.ts` |
| Reconnecting and resyncing | `tests/unit/realtime.test.ts`, `tests/e2e/live.spec.ts` |
| Accessibility on every page, at three widths, in both themes | `tests/e2e/accessibility.spec.ts` |

## How to see each feature

- **Permissions:** sign in as the viewer. There is no cancel button, and the API answers 403.
- **CSV export:** press **Export CSV** on the requests page. It exports every request that matches the current filters.
- **Marker clustering:** zoom out on the live map. Click a group to zoom in on it.
- **Stale location:** Mei Lin Zhou's tracker stops for about 40 seconds of every 90. After 15 seconds without an update she is marked "Out of date".
- **Reconnecting:** press **Pause updates** on the live map, wait, then resume. Or stop the server while a page is open.
- **Ignored events:** the simulator sends some events twice or late. The live map counts how many were ignored.
- **Expired session:** start the app with `SESSION_TTL_SECONDS=20`.
- **Loading states:** start the app with `API_LATENCY_MS=3000`.

## API

All routes are under `/api`. All but login and logout need a session.

| Method | Path | Returns | Errors |
| --- | --- | --- | --- |
| POST | `/auth/login` | The user, and sets the cookie | 400, 401, 403 |
| GET | `/auth/me` | The signed-in user | 401 |
| POST | `/auth/logout` | 204 | 403 |
| GET | `/requests` | A page of requests, with page metadata | 400, 401 |
| GET | `/requests/export` | All matching requests as CSV | 400, 401 |
| GET | `/requests/summary` | Count per status | 401 |
| GET | `/requests/board` | All requests in short form, for the charts | 401 |
| GET | `/requests/:id` | One request | 401, 404 |
| POST | `/requests/:id/cancel` | The cancelled request | 401, 403, 404, 409 |
| GET | `/providers` | All providers | 401 |
| GET | `/directions?from=lat,lng&to=lat,lng` | The route between two places | 400, 401, 404 |
| GET | `/events` | Live updates (Server-Sent Events) | 401 |

`/requests` takes `search`, `status`, `sort`, `order`, `page` and `pageSize`. `/requests/export` takes the same, without the last two.

Errors have the form `{ "error": { "code": "not_pending", "message": "…" } }`.

## Architecture

```
src/
  app/          pages and /api routes
  features/     one folder per area: auth, live-map, overview, providers, requests, shell
  components/   shared components
  hooks/        shared hooks, mostly TanStack Query
  services/     API calls (axios)
  realtime/     the live connection and event handling
  server/       mock store, simulator, sessions (server only)
  schemas/      Zod schemas shared by server and browser
  constants/, types/, lib/, styles/
tests/          unit/ (Vitest) and e2e/ (Playwright)
```

- Features do not import each other, and browser code does not import `src/server`. ESLint enforces both.
- Search, filter, sort and page are kept in the URL, so they survive a reload and can be shared.
- The API does the searching, sorting and paging. TanStack Table only displays the result.
- MapLibre is used only in `components/map`, so the map provider can be swapped in one place. It loads only when a map is about to be shown.
- The charts use Recharts, only in `components/charts`.

## Synchronization

- **One store.** The API and the simulator write to the same in-memory store. Each change gets a sequence number, is saved as the record's `version`, and is sent as an event, so the API and the live updates always match.
- **Duplicate and old events.** The client remembers the latest version of each record. It ignores an event with an ID it has seen or a lower sequence number. API responses are checked the same way, so a slow response cannot overwrite a newer event.
- **Reconnecting.** The client retries with increasing delays, treats 15 seconds of silence as a lost connection, and refetches everything once it is connected again.
- **Server-Sent Events, not WebSocket.** Live data only flows one way, from the server to the browser, which is what SSE is made for. Actions such as cancelling are normal API requests, so they get status codes, permission checks and error handling. SSE also runs over plain HTTP in a normal Next.js route, with the same session cookie. WebSocket would only be worth adding if the browser had to stream data back, such as a provider sending their own location.

## Security

In this project:

- The API checks the session on every protected route, and the admin role before cancelling. Hiding the button from viewers is only for convenience.
- The session cookie is signed (HMAC-SHA-256), `HttpOnly` and `SameSite=Lax`, and `Secure` over HTTPS.
- Requests that change data are refused when `Origin` does not match the host.
- Passwords are stored as scrypt hashes in server-only files. No secrets are sent to the browser.
- Input is validated with Zod. A Content Security Policy and other security headers are set.

In production:

- **Session cookies:** use a `__Host-` cookie that is always `Secure`. Sign in through the company's identity provider, with MFA for admins. Keep sessions in a shared store such as Redis, with idle and absolute timeouts, a new ID at sign-in, and a way to revoke them. Rate-limit sign-in.
- **CSRF:** keep `SameSite`, check `Origin` against a fixed list, and add a CSRF token to every request that changes data. Never change data on GET.
- **Backend authorization:** the backend that owns the data checks permissions on every call and does not rely on Next.js. Deny by default, and check access to the specific record as well as the role. Cancel with one atomic update (`… WHERE id = ? AND status = 'pending'`). Write every change to an audit log. Apply the same checks to live updates.
- **Content Security Policy:** use nonces instead of `'unsafe-inline'`.

## Limitations

- It uses mock data. There is no dedicated backend or database.
- Tested in Chrome only.

## Assumptions

- Only pending requests can be cancelled.
- Viewers can see everything that admins can see.
- A request has at most one provider, and a provider handles one request at a time.
- Providers accept and complete requests themselves (the simulator does this), so there is no screen for assigning them.
- A location is out of date after 15 seconds without an update.

## Credits

- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, under the Open Database License, served by [OpenFreeMap](https://openfreemap.org) in the [OpenMapTiles](https://openmaptiles.org) schema. `src/features/auth/dot-map/london.bin` and `src/server/street-routes.json` are derived from it and have the same licence. The routes were calculated with [OSRM](https://project-osrm.org).
- [Mona Sans](https://github.com/github/mona-sans) by GitHub, under the SIL Open Font License ([copy](src/app/fonts/OFL.txt)).
