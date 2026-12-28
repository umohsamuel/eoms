# Operations dashboard

A small admin dashboard for a service request platform. Operations staff can see at a glance who is waiting, watch provider locations live, and cancel pending requests. The API, data, live events and map are all local, so nothing else needs to be running. Once installed, it works offline.

Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, TanStack Query, TanStack Table 9, Radix UI and GSAP. Charts and maps are drawn on canvas and SVG without a chart or map library.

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

Data is held in memory: restarting the server restores the seed. Optional settings are in [.env.example](.env.example). To judge speed or animation, use `npm run build && npm start`; the development server is much slower.

| Page | Path | What it is for |
| --- | --- | --- |
| Overview | `/dashboard` | Counts, every request as one disc, the last two hours, who has waited longest, where the crew is |
| Requests | `/requests` | Search, filter, sort and page through all requests |
| Request | `/requests/REQ-1034` | Route on the map, journey so far, coordinates, cancel (admin) |
| Live map | `/live` | Every provider's position and last update, and the job they are on |
| Providers | `/providers` | Each provider's status and completed jobs |

## Things to try

- **Rewind:** drag along the two-hour timeline on the overview, or press **Replay**. The counts and the board show that moment.
- **Jump anywhere:** press Ctrl K (⌘ K on a Mac) and type an ID, customer or page.
- **Follow a courier:** choose one on the live map. The camera frames the courier and the whole job. Drag, scroll, pinch or use the arrow keys to move the map.
- **Stale location:** Mei Lin Zhou's tracker (PRV-03) goes silent for about 40 seconds of every 90. After 15 seconds without an update the pin turns orange and the row reads "Out of date".
- **Reconnection:** choose **Pause updates** on the live map, wait, then resume. The page catches up from the API.
- **Lost connection:** stop the server while a page is open. A banner says that the data may be old, and the page recovers when the server returns. Sessions are in memory too, so you will be asked to sign in again.
- **Expired session:** start with `SESSION_TTL_SECONDS=20`. After signing in again you return to the page you were on.
- **Ignored events:** the simulator deliberately re-sends some events twice or late. The counter under the list on the live map shows how many were ignored.
- **Loading states:** start with `API_LATENCY_MS=3000` to see each page's skeleton. The page loader appears after every sign-in.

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
| Filtering, pagination, error recovery | `tests/unit/requests.test.tsx`, `tests/e2e/requests.spec.ts` |
| Admin cancellation; unauthorized and invalid cancellation | `tests/unit/api.test.ts`, `tests/unit/requests.test.tsx`, `tests/e2e/requests.spec.ts` |
| Duplicate and outdated events do not overwrite newer state | `tests/unit/realtime.test.ts`, `tests/unit/requests.test.tsx`, `tests/e2e/live.spec.ts` |
| Sign in, view a request, cancel it | `tests/e2e/requests.spec.ts` |
| Reconnection and resynchronisation | `tests/unit/realtime.test.ts`, `tests/e2e/live.spec.ts` |
| Accessibility (axe) and no sideways scrolling: every page, three widths, both themes | `tests/e2e/accessibility.spec.ts` |
| Figures behind the charts and the map | `tests/unit/insights.test.ts`, `board-layout.test.ts`, `swarm.test.ts`, `geography.test.ts` |
| Pages at rest use no animation frames | `tests/e2e/live.spec.ts` |

## Design

The interface is a flip-dot board, like the departure signs that show one disc per dot. One disc is one request, so the counts, the board and the timeline are the same thing at different zoom levels.

**Three colours, each with one meaning**, in a light and a dark step:

| Colour | Light | Dark | Means |
| --- | --- | --- | --- |
| Tangerine | `#dc5a0a` | `#f96a14` | Someone is waiting, or something needs attention |
| Lilac | `#7e6ade` | `#a78ce5` | Moving, live or selected |
| Pine | `#01603a` | `#56ac88` | The ground, and work that is settled |

Cancelled requests have no colour: a hollow, crossed-out disc. Every status also has its own shape and label, so colour is never the only signal. The tokens are at the top of [globals.css](src/app/globals.css) and use `light-dark()`. The theme follows the device until someone picks one.

**Motion explains a change or stays out of the way.** Discs turn over when a count changes, and travel when the board is regrouped. Replies to a click are short and can be interrupted, and the search opened with Ctrl K is simply there. With reduced motion switched on, everything simply appears.

**Loading** has three stages: a page loader on the first visit, skeletons of unlit dots in the exact layout of what is coming, and nothing at all when a response takes less than about 0.1 seconds. Data that is already on screen stays there while it refreshes.

## API

All routes are under `/api` and, except login and logout, need a session.

| Method | Path | Success | Errors |
| --- | --- | --- | --- |
| POST | `/auth/login` | 200 user, sets cookie | 400, 401, 403 |
| GET | `/auth/me` | 200 user, session expiry | 401 |
| POST | `/auth/logout` | 204 | 403 |
| GET | `/requests` | 200 page of requests, page metadata | 400, 401 |
| GET | `/requests/summary` | 200 count per status | 401 |
| GET | `/requests/board` | 200 every request in brief, for the charts | 401 |
| GET | `/requests/:id` | 200 request | 401, 404 |
| POST | `/requests/:id/cancel` | 200 cancelled request | 401, 403, 404, 409 |
| GET | `/providers` | 200 providers, server time | 401 |
| GET | `/events` | 200 event stream | 401 |

`GET /requests` accepts `search`, `status`, `sort` (`id`, `customer`, `provider`, `status`, `createdAt`, `updatedAt`), `order`, `page` and `pageSize`. Errors look like `{ "error": { "code": "not_pending", "message": "…" } }`.

`/api/test-controls` lets the browser tests drive the simulator. It answers 404 unless the server runs with `E2E_TEST_CONTROLS=1`.

## How it works

```
src/
  app/          pages, their loading states, and /api route handlers
  components/   shell/ (sidebar, top bar), one folder per page, dots/ and ui/ (shared pieces)
  hooks/        TanStack Query hooks, URL state
  lib/          shared contracts, API client, realtime logic, chart and map maths (no React)
  server/       store, sessions, simulator, request guards (server only)
scripts/        builds the map data
tests/          unit/ (Vitest) and e2e/ (Playwright)
```

**One source of truth.** API handlers and the simulator write through the same `OperationsStore`. Every write increases a sequence number, stamps it on the entity as `version`, and emits an event. The REST data and the live data therefore cannot drift apart.

**Event ordering.** The client's `EventLedger` remembers the newest version it has seen of each entity. It drops events with a known ID or an older sequence number. It also checks API responses, so a slow response cannot undo a newer event that arrived while it was in flight.

**Transport.** Live updates use Server-Sent Events. Data flows only from server to client, and SSE works in a plain route handler with the normal session cookie. The client handles backoff itself, treats 15 seconds of silence as a lost connection, and refetches everything whenever a stream opens.

**Lists after a live change.** A visible row updates immediately. The list and counts are then refetched, because only the API knows whether the row still matches the filter, sort and page.

**Table state in the URL.** Search, status, sort and page survive a reload and can be shared as a link.

**The map** is a 51 KB file of water, parks and main roads in London, drawn as dots. `node scripts/build-map-data.mjs` rebuilds it. The app itself never contacts a map service.

**A page that breaks** takes only itself down. The sidebar, top bar and live connection keep working, and **Try again** loads its data afresh.

### Performance

- A page at rest does no work of its own. Canvases draw only when something changes, and the browser's compositor glides the couriers between updates without any script. This is also why scroll effects use `IntersectionObserver`: GSAP's ScrollTrigger keeps an animation frame loop running for as long as it is loaded.
- Entrance animations fill `backwards`, never `forwards`. Holding the last frame would keep hundreds of dots in GPU layers of their own.
- Each page asks the browser to fetch its data while the code is still downloading (`src/server/preload.ts`).

Measured on a production build, in Chrome on a laptop with a 144 Hz screen:

| What | Result |
| --- | --- |
| Main thread at rest, per second | 7 to 16 ms, depending on the page |
| Median frame while animating, processor slowed 4× | 7 ms |
| First paint / main content, phone with processor slowed 4× on 1.6 Mbps | 0.8 to 1.0 s / 2.8 to 3.4 s |
| Layout shift | 0.01 or less |

### Limits

- State lives in one Node.js process. It will not work across several instances or on serverless hosting without a shared database and message broker.
- The simulator stops creating requests at 400, after roughly two hours. It always leaves at least four pending, so there is something to cancel.
- The interface needs Chrome or Edge 125, Firefox 128, Safari 18, or newer. Only Chrome has been tested.
- The map covers London, where the seed data is.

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

## Credits

- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, under the Open Database License. `src/lib/map/london.bin` is derived from it and carries the same licence. It was read from [OpenFreeMap](https://openfreemap.org) tiles in the [OpenMapTiles](https://openmaptiles.org) schema.
- [Mona Sans](https://github.com/github/mona-sans) by GitHub, under the SIL Open Font License ([copy](src/app/fonts/OFL.txt)). The licence reserves the name "Mona", so the file is unmodified.
