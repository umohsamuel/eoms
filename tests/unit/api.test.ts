import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { GET as me } from "@/app/api/auth/me/route";
import { GET as directions } from "@/app/api/directions/route";
import { GET as events } from "@/app/api/events/route";
import { GET as providers } from "@/app/api/providers/route";
import { POST as cancel } from "@/app/api/requests/[id]/cancel/route";
import { GET as detail } from "@/app/api/requests/[id]/route";
import { GET as board } from "@/app/api/requests/board/route";
import { GET as exportCsv } from "@/app/api/requests/export/route";
import { GET as list } from "@/app/api/requests/route";
import { GET as summary } from "@/app/api/requests/summary/route";
import { POST as testControls } from "@/app/api/test-controls/route";
import { API_ROUTES } from "@/constants/api";
import { SESSION_COOKIE } from "@/constants/session";
import { metersBetween } from "@/lib/geo";
import { getRuntime } from "@/server/runtime";
import { Sessions } from "@/server/sessions";
import { verifyCredentials } from "@/server/users";
import type { RequestStatus } from "@/types/requests";

const ORIGIN = "http://localhost:3000";
const ADMIN = { email: "admin@example.test", password: "admin-demo-2026" };
const VIEWER = { email: "viewer@example.test", password: "viewer-demo-2026" };

type Options = { cookie?: string; method?: string; body?: unknown; origin?: string };

function request(path: string, { cookie, method = "GET", body, origin }: Options = {}) {
  const headers = new Headers({ host: "localhost:3000" });
  if (cookie) headers.set("cookie", cookie);
  if (origin) headers.set("origin", origin);
  return new NextRequest(`${ORIGIN}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function signIn(credentials: typeof ADMIN): Promise<string> {
  const response = await login(request("/api/auth/login", { method: "POST", body: credentials }));
  expect(response.status).toBe(200);
  return `${SESSION_COOKIE}=${response.cookies.get(SESSION_COOKIE)?.value}`;
}

const getUser = ({ email, password }: typeof ADMIN) => verifyCredentials(email, password)!;
const params = (id: string) => ({ params: Promise.resolve({ id }) });
const cancelRequest = (id: string, options: Options = {}) =>
  cancel(request(`/api/requests/${id}/cancel`, { method: "POST", ...options }), params(id));

function firstWith(status: RequestStatus): string {
  const found = getRuntime().store.listAllRequests().find((item) => item.status === status);
  if (!found) throw new Error(`No ${status} request in the seed`);
  return found.id;
}

const statusOf = (id: string) => getRuntime().store.getRequest(id)?.status;

beforeEach(() => getRuntime().store.reset());
afterEach(() => vi.unstubAllEnvs());

describe("authentication", () => {
  it("rejects every protected endpoint without a session", async () => {
    const responses = await Promise.all([
      me(request("/api/auth/me")),
      list(request("/api/requests")),
      summary(request("/api/requests/summary")),
      board(request("/api/requests/board")),
      detail(request("/api/requests/REQ-1001"), params("REQ-1001")),
      cancelRequest(firstWith("pending")),
      providers(request("/api/providers")),
      directions(request("/api/directions")),
      events(request("/api/events")),
    ]);
    expect(responses.map(({ status }) => status)).toEqual(Array(9).fill(401));
  });

  it("sets an HttpOnly cookie and reports the signed-in user", async () => {
    const response = await login(request("/api/auth/login", { method: "POST", body: VIEWER }));
    expect(response.headers.get("set-cookie")).toMatch(/HttpOnly/i);
    expect(response.headers.get("set-cookie")).toMatch(/SameSite=lax/i);

    const profile = await me(request("/api/auth/me", { cookie: await signIn(VIEWER) }));
    const body = await profile.json();
    expect(body.user).toMatchObject({ email: VIEWER.email, role: "viewer" });
    expect(JSON.stringify(body)).not.toContain("passwordHash");
  });

  it("gives the same answer for a wrong password and an unknown account", async () => {
    const attempt = (body: unknown) =>
      login(request("/api/auth/login", { method: "POST", body })).then(async (response) => [
        response.status,
        await response.json(),
      ]);
    const wrongPassword = await attempt({ ...ADMIN, password: "wrong" });
    expect(wrongPassword[0]).toBe(401);
    expect(await attempt({ email: "nobody@example.test", password: "wrong" })).toEqual(wrongPassword);
  });

  it("distinguishes an expired session, and ends a session on sign-out", async () => {
    const cookie = await signIn(ADMIN);
    await logout(request("/api/auth/logout", { method: "POST", cookie }));
    const signedOut = await me(request("/api/auth/me", { cookie }));
    expect((await signedOut.json()).error.code).toBe("unauthenticated");

    const second = await signIn(ADMIN);
    getRuntime().sessions.expireAll();
    const expired = await me(request("/api/auth/me", { cookie: second }));
    expect(expired.status).toBe(401);
    expect((await expired.json()).error.code).toBe("session_expired");
  });

  it("accepts a session on every copy of the server that has the same secret", () => {
    const secret = "a-secret-that-every-copy-shares-01";
    const { token, session } = new Sessions(secret).create(getUser(ADMIN));
    expect(new Sessions(secret).find(token)).toEqual({ state: "active", session });
    expect(new Sessions("another-secret").find(token)).toEqual({ state: "missing" });
    const later = () => session.expiresAt;
    expect(new Sessions(secret, 60, later).find(token)).toEqual({ state: "expired" });
  });

  it("refuses a cookie that someone changed, such as a viewer who wants to be an admin", async () => {
    const cookie = await signIn(VIEWER);
    const [payload, signature] = cookie.slice(SESSION_COOKIE.length + 1).split(".");
    const session = JSON.parse(Buffer.from(payload, "base64url").toString());
    session.user.role = "admin";
    const forged = Buffer.from(JSON.stringify(session)).toString("base64url");
    for (const value of [`${forged}.${signature}`, forged, `${forged}.`, `${payload}.x`, "a.b.c"]) {
      const response = await me(request("/api/auth/me", { cookie: `${SESSION_COOKIE}=${value}` }));
      expect(response.status).toBe(401);
    }
  });

  it("says what is missing when Vercel has no secret, instead of signing in for one page", async () => {
    vi.stubEnv("VERCEL", "1");
    const signInOnVercel = () =>
      login(request("/api/auth/login", { method: "POST", body: ADMIN }));
    const refused = await signInOnVercel();
    expect(refused.status).toBe(500);
    expect((await refused.json()).error.message).toContain("SESSION_SECRET");
    vi.stubEnv("SESSION_SECRET", "too short");
    expect((await signInOnVercel()).status).toBe(500);
    vi.stubEnv("SESSION_SECRET", "x".repeat(32));
    expect((await signInOnVercel()).status).toBe(200);
  });
});

describe("reading requests", () => {
  it("returns a filtered page with its metadata", async () => {
    const cookie = await signIn(VIEWER);
    const response = await list(
      request("/api/requests?status=pending&page=2&pageSize=5", { cookie }),
    );
    const body = await response.json();
    expect(body.meta).toEqual({ page: 2, pageSize: 5, totalItems: 12, totalPages: 3 });
    expect(body.data).toHaveLength(5);
  });

  it("returns every request to the board, with the times its charts need and no addresses", async () => {
    const cookie = await signIn(VIEWER);
    const { data } = await (await board(request("/api/requests/board", { cookie }))).json();
    expect(data).toHaveLength(getRuntime().store.requestCount);
    for (const item of data) {
      expect(item).not.toHaveProperty("pickup");
      expect(item.acceptedAt === null).toBe(["pending", "cancelled"].includes(item.status));
      expect(item.closedAt === null).toBe(["pending", "accepted"].includes(item.status));
    }
  });

  it("exports every request that matches the filters, on all pages, as CSV", async () => {
    const cookie = await signIn(VIEWER);
    const response = await exportCsv(
      request("/api/requests/export?status=completed&sort=id&order=asc", { cookie }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/csv");
    expect(response.headers.get("content-disposition")).toContain("requests.csv");

    const [header, ...rows] = (await response.text()).trimEnd().split("\r\n");
    expect(header).toMatch(/^Request ID,Customer,Service,Status,Provider,/);
    expect(rows).toHaveLength(getRuntime().store.summary().completed);
    expect(rows.every((row) => row.includes(",Completed,"))).toBe(true);
    expect(rows).toEqual([...rows].sort());

    expect((await exportCsv(request("/api/requests/export"))).status).toBe(401);
    const invalid = request("/api/requests/export?status=lost", { cookie });
    expect((await exportCsv(invalid)).status).toBe(400);
  });

  it("answers 400 to invalid parameters and 404 to an unknown request", async () => {
    const cookie = await signIn(VIEWER);
    expect((await list(request("/api/requests?sort=password", { cookie }))).status).toBe(400);
    const missing = await detail(request("/api/requests/REQ-1", { cookie }), params("REQ-1"));
    expect(missing.status).toBe(404);
  });
});

describe("cancelling a request", () => {
  it("lets an admin cancel a pending request", async () => {
    const id = firstWith("pending");
    const response = await cancelRequest(id, { cookie: await signIn(ADMIN) });
    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject({ id, status: "cancelled" });
    expect(statusOf(id)).toBe("cancelled");
  });

  it("refuses a viewer with 403 and changes nothing", async () => {
    const id = firstWith("pending");
    const response = await cancelRequest(id, { cookie: await signIn(VIEWER) });
    expect(response.status).toBe(403);
    expect(statusOf(id)).toBe("pending");
  });

  it.each(["accepted", "completed", "cancelled"] as const)(
    "answers 409 when the request is already %s",
    async (status) => {
      const id = firstWith(status);
      const response = await cancelRequest(id, { cookie: await signIn(ADMIN) });
      expect(response.status).toBe(409);
      expect((await response.json()).error.currentStatus).toBe(status);
      expect(statusOf(id)).toBe(status);
    },
  );

  it("accepts only one of two simultaneous cancellations", async () => {
    const cookie = await signIn(ADMIN);
    const id = firstWith("pending");
    const responses = await Promise.all([cancelRequest(id, { cookie }), cancelRequest(id, { cookie })]);
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);
  });

  it("answers 404 for an unknown request", async () => {
    expect((await cancelRequest("REQ-1", { cookie: await signIn(ADMIN) })).status).toBe(404);
  });

  it("refuses a cross-origin call even with a valid admin session", async () => {
    const id = firstWith("pending");
    const response = await cancelRequest(id, {
      cookie: await signIn(ADMIN),
      origin: "https://attacker.example",
    });
    expect(response.status).toBe(403);
    expect(statusOf(id)).toBe("pending");
  });
});

it("hides the test controls unless they are switched on", async () => {
  const response = await testControls(
    request("/api/test-controls", { method: "POST", body: { action: "reset" } }),
  );
  expect(response.status).toBe(404);
});

describe("directions", () => {
  const ask = async (path: string) => directions(request(path, { cookie: await signIn(VIEWER) }));

  it("leads from one place to another along the streets", async () => {
    const { pickup, destination } = getRuntime().store.listAllRequests()[0];
    const response = await ask(API_ROUTES.directions(pickup, destination));
    const { meters, path } = (await response.json()).data;
    expect(path.length).toBeGreaterThan(10);
    expect(path[0]).toEqual({ lat: pickup.lat, lng: pickup.lng });
    expect(path.at(-1)).toEqual({ lat: destination.lat, lng: destination.lng });
    expect(meters).toBeGreaterThan(metersBetween(pickup, destination));
  });

  it("explains what is wrong with a question that it cannot answer", async () => {
    expect((await ask("/api/directions?from=51.5&to=here")).status).toBe(400);
    expect((await ask("/api/directions?from=0,0&to=1,1")).status).toBe(404);
  });
});
