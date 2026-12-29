# Operations dashboard

A small admin dashboard for a service request platform. Operations staff can see at a glance who is waiting, watch provider locations live, and cancel pending requests. The API, data and live events are all local, so nothing else needs to be running. Only the streets on the maps come from the internet; without it, the providers still show on an empty map.

Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, TanStack Query, TanStack Table 9, axios, Radix UI and MapLibre. The charts are plain HTML and SVG.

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

Data is held in memory: restarting the server restores the seed. Optional settings are in [.env.example](.env.example). Set `SITE_URL` before building for a real address, because the sitemap, robots.txt and link previews are written at build time. To judge speed or animation, use `npm run build && npm start`; the development server is much slower.

| Page | Path | What it is for |
| --- | --- | --- |
| Overview | `/dashboard` | Counts, the last two hours, who has waited longer than usual, where providers are, the audit trail |
| Requests | `/requests` | Search, filter, sort and page through all requests |
| Request | `/requests/REQ-1034` | Route on the map, journey so far, coordinates, cancel (admin) |
| Live map | `/live` | Every provider's position and last update, and the job they are on |
| Providers | `/providers` | Each provider's status and completed jobs |

## Things to try

- **Rewind:** drag along the two-hour chart on the overview, or press **Replay**. The counts and charts show that moment.
- **Jump anywhere:** press Ctrl K (⌘ K on a Mac) and type an ID, customer or page.
- **Follow a provider:** choose one on the live map. The camera frames the whole job. The coloured line is where they are going now, the faint one is done, and the dashed one is still to come.
- **See who did what:** cancel a request as the admin. Your name appears in the audit trail and in the journey of the request.
- **Stale location:** Mei Lin Zhou's tracker (PRV-03) goes silent for about 40 seconds of every 90. After 15 seconds without an update the pin turns orange and the row reads "Out of date".
- **Reconnection:** choose **Pause updates** on the live map, wait, then resume. The page catches up from the API.
- **Lost connection:** stop the server while a page is open. A banner says that the data may be old, and the page recovers when the server returns. Without `SESSION_SECRET`, a restart also signs you out.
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
| Figures behind the charts, and the audit trail | `tests/unit/insights.test.ts`, `tests/e2e/requests.spec.ts` |
| Providers follow the streets, and a job ends at its destination | `tests/unit/simulator.test.ts`, `tests/unit/route.test.ts`, `tests/e2e/live.spec.ts` |
| Spacing, corners and colours come from the design system | `tests/unit/design-system.test.ts` |
| Sign-in redirect, robots.txt, sitemap, link previews, icons | `tests/e2e/public.spec.ts` |
| Pages at rest use no animation frames | `tests/e2e/live.spec.ts` |

The browser tests run in four groups at once, each with its own server on ports 3100 to 3103.

## Design

Two ideas decide most questions here. From *The Design of Everyday Things*: something you can use should look like it, and always look the same. From *Don't Make Me Think*: use one name for one thing, and line things up so that the page can be scanned.

**Two colours, each with one meaning, and one neutral for everything else:**

| Token | Light | Dark | Means |
| --- | --- | --- | --- |
| `attention` | `#dc5a0a` | `#f96a14` | Someone is waiting, or something is wrong |
| `progress` | `#7e6ade` | `#a78ce5` | Under way right now |
| `settled`, `ink`, `panel` … | greens so dark or pale that they read as neutral | | Finished work, text, surfaces, controls, whatever is chosen |

Colour never means "selected" or "clickable". Every status also has its own shape and label, so colour is never the only signal.

**Space** comes in steps of 4, 8, 12, 16, 24, 32, 48 and 64 px. Two have a name: the `gutter` (16 px) is between blocks, and the `inset` (24 px, 16 on phones) is between the edge of a block and its content.

**Corners** have three sizes: `panel` (24 px) for blocks, `inner` (12 px) for things inside a block, `mark` (4 px) in charts. Controls are fully round.

**Lines** separate rows of one list, and nothing else. Blocks have no border.

| It looks like this | So it |
| --- | --- |
| Filled with the text colour | is the main action, or is chosen |
| Outlined | can be pressed, or typed in |
| Underlined | is a link |
| Gets a background under the pointer | opens as a whole row |

Controls are 44 px high, or 48 px in the sign-in form. There are two large text sizes, `page` and `lead`; below them come `title`, body text, `text-sm` and `text-xs`.

The tokens are in [tokens.css](src/styles/tokens.css) and use `light-dark()`. The theme follows the device until someone picks one. A unit test fails when a value outside the system appears.

**Motion explains a change or stays out of the way.** Replies to a click are short and can be interrupted. With reduced motion switched on, everything simply appears.

**Dots** are the brand: the wordmark, the page loader, the navigation icons, the error pages and the map next to the sign-in form. They never carry data.

**Loading** has three stages: a page loader after sign-in, skeletons in the layout of what is coming, and nothing at all when a response takes less than about 0.1 seconds. Data that is already on screen stays there while it refreshes.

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
| GET | `/directions?from=lat,lng&to=lat,lng` | 200 the way along the streets, and its length | 400, 401, 404 |
| GET | `/events` | 200 event stream | 401 |

`GET /requests` accepts `search`, `status`, `sort` (`id`, `customer`, `provider`, `status`, `createdAt`, `updatedAt`), `order`, `page` and `pageSize`. Errors look like `{ "error": { "code": "not_pending", "message": "…" } }`.

`/api/test-controls` lets the browser tests drive the simulator. It answers 404 unless the server runs with `E2E_TEST_CONTROLS=1`.

## How it works

```
src/
  app/          pages, their loading states, /api route handlers, and the SEO files
  features/     one folder per area: auth, live-map, overview, providers, requests, shell
  components/   shared pieces: ui, charts, map, domain, brand, seo
  hooks/        shared hooks, most of them around TanStack Query
  services/     every request to the API, with axios, typed
  realtime/     the live connection, and what its events change
  constants/    routes, API paths, query keys, labels, limits
  schemas/      Zod schemas that server and browser share
  types/        types that several parts share
  lib/          plain functions
  server/       store, simulator, sessions, mock data (server only)
  styles/       tokens first, then one file per area
  proxy.ts      sends signed-out visitors to the sign-in page
scripts/        builds the images, the dot map and the street routes
tests/          unit/ (Vitest) and e2e/ (Playwright)
```

**Imports go one way:** `app` uses `features`, and `features` use the shared folders. Features never import each other, and browser code never imports `src/server`. Only `services` uses axios, and only `components/map` uses MapLibre. ESLint enforces all of this.

**One source of truth.** API handlers and the simulator write through the same `OperationsStore`. Every write increases a sequence number, stamps it on the entity as `version`, and emits an event. The REST data and the live data therefore cannot drift apart.

**Event ordering.** The client's `EventLedger` remembers the newest version it has seen of each entity. It drops events with a known ID or an older sequence number. It also checks API responses, so a slow response cannot undo a newer event that arrived while it was in flight.

**Transport.** Live updates use Server-Sent Events. Data flows only from server to client, and SSE works in a plain route handler with the normal session cookie. The client handles backoff itself, treats 15 seconds of silence as a lost connection, and refetches everything whenever a stream opens.

**Lists after a live change.** A visible row updates immediately. The list and counts are then refetched, because only the API knows whether the row still matches the filter, sort and page.

**How providers move.** The simulator drives each of them along real streets: to the pickup, a stop, to the destination, a stop to hand over. Then the request is completed, and the provider waits there for the next job. They drive at about twelve times real speed, so a job takes a few minutes. The streets between all places of the mock data were worked out once and are stored in `street-routes.json`.

**Table state in the URL.** Search, status, sort and page survive a reload and can be shared as a link.

**The maps** use [MapLibre](https://maplibre.org) with streets from [OpenFreeMap](https://openfreemap.org), which needs no account or key. OpenFreeMap promises no uptime, so production should use a paid provider or host the tiles. The rest of the app only knows the interface in `map-engine.ts`, so another map library means replacing one file. The map loads only when it comes near the screen.

**Generated files.** With the development server running, `node scripts/build-images.mjs` redraws the icons and the link preview. `node scripts/build-map-data.mjs` rebuilds the dot map, and `node scripts/build-street-routes.mjs` the street routes. Run the last one after changing `src/server/places.ts`.

**Search engines and AI tools.** `/robots.txt`, `/sitemap.xml` and `/llms.txt` are generated from the same constants as the navigation. Only the sign-in page is public; all other pages are marked `noindex`.

**A page that breaks** takes only itself down. The sidebar, top bar and live connection keep working, and **Try again** loads its data afresh.

### Performance

- A page at rest does no work of its own, and providers glide between updates without a frame loop.
- Each page asks the browser to fetch its data while the code is still downloading (`src/server/preload.ts`).
- The map library is by far the largest download, so it loads on its own, and only for a map that is about to be seen.

Measured on a production build in Chrome on one laptop. The phone is simulated, with the processor slowed 4× on slow 4G. Expect other numbers on other machines.

| Page | Script | Desktop: first paint, main content | Phone: first paint, main content |
| --- | --- | --- | --- |
| Sign in | 191 KB | 0.3 s, 0.3 s | 0.7 s, 0.7 s |
| Overview | 262 KB | 0.4 s, 0.7 s | 0.8 s, 3.1 s |
| Requests | 268 KB | 0.6 s, 1.0 s | 0.9 s, 4.0 s |
| Request | 524 KB with the map | 0.6 s, 0.6 s | 1.0 s, 3.1 s |
| Live map | 521 KB with the map | 0.5 s, 0.5 s | 0.9 s, 3.6 s |
| Providers | 255 KB | 0.5 s, 1.4 s | 0.9 s, 3.5 s |

### Limits

- Requests and provider positions live in the memory of one Node.js process. Hosts such as Vercel may run several copies and stop idle ones. Signing in works there, but each copy has its own mock data: a cancellation can disappear, and the data starts over after a quiet period. Sharing it needs a database and a message broker.
- The mock data keeps the latest 400 requests. The audit trail is built from them, so it forgets older ones too.
- Each open tab holds one live connection. Browsers allow six per site over HTTP/1.1, so a seventh tab stalls. HTTP/2 in production removes that limit.
- The interface needs Chrome or Edge 125, Firefox 128, Safari 18, or newer. Only Chrome has been tested.
- The mock data is in London.

## Security

What this project does:

- **Permissions are enforced by the API.** `withSession(handler, { role: "admin" })` guards the cancel route. Hiding the button from viewers is only a convenience. Tests call the API directly as a viewer and expect 403.
- **Sessions are signed.** The cookie holds the user and the expiry, signed with `SESSION_SECRET` (HMAC-SHA-256), so a changed cookie is refused. It is `HttpOnly` and `SameSite=Lax`, plus `Secure` over HTTPS. Client code never sees it. Signing out deletes the cookie, but only the server that handled it refuses a copy of that cookie; other copies of the server accept it until it expires, after 30 minutes at most.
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
- Record every change in an append-only audit log. The audit trail here is only a view of the requests, so it cannot prove anything.
- Apply the same checks to the live stream: only send events the user may see, and close it when the session ends. This project already closes streams of ended sessions within five seconds.

### Content Security Policy

The policy here allows inline scripts because Next.js inlines its bootstrap code. Production should use per-request nonces instead.

## Credits

- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, under the Open Database License. Two files here are derived from it and carry the same licence:
  - `src/features/auth/dot-map/london.bin`, read from [OpenFreeMap](https://openfreemap.org) tiles in the [OpenMapTiles](https://openmaptiles.org) schema.
  - `src/server/street-routes.json`, worked out by [OSRM](https://project-osrm.org) on [routing.openstreetmap.de](https://routing.openstreetmap.de/about.html), run by FOSSGIS.
- [Mona Sans](https://github.com/github/mona-sans) by GitHub, under the SIL Open Font License ([copy](src/app/fonts/OFL.txt)). The licence reserves the name "Mona", so the file is unmodified.
