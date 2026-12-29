import { expect, test as base, type Page } from "@playwright/test";

const ACCOUNTS = {
  admin: { email: "admin@example.test", password: "admin-demo-2026" },
  viewer: { email: "viewer@example.test", password: "viewer-demo-2026" },
};

/** The tests use a map without streets, so that they do not depend on somebody else's server. */
const EMPTY_MAP = {
  version: 8,
  sources: {},
  layers: [{ id: "background", type: "background", paint: { "background-color": "#c8d3c6" } }],
};

export const testWithoutReset = base.extend({
  context: async ({ context }, provide) => {
    await context.route("https://tiles.openfreemap.org/**", (route) =>
      route.fulfill({ json: EMPTY_MAP, headers: { "access-control-allow-origin": "*" } }),
    );
    await provide(context);
  },
});

export const test = testWithoutReset.extend({
  page: async ({ page, request }, provide) => {
    await control(page, { action: "reset" }, request);
    await provide(page);
  },
});

export async function control(
  page: Page,
  action: Record<string, unknown>,
  request = page.request,
): Promise<void> {
  const response = await request.post("/api/test-controls", { data: action });
  expect(response.ok()).toBe(true);
}

export async function submitLogin(page: Page, role: keyof typeof ACCOUNTS): Promise<void> {
  await page.getByLabel("Email").fill(ACCOUNTS[role].email);
  await page.getByLabel("Password").fill(ACCOUNTS[role].password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

export async function signIn(page: Page, role: keyof typeof ACCOUNTS, path = "/dashboard") {
  const response = await page.request.post("/api/auth/login", { data: ACCOUNTS[role] });
  expect(response.ok()).toBe(true);
  await page.addInitScript(() => sessionStorage.setItem("booted", "1"));
  await page.goto(path);
  // Phones have it in the menu.
  await expect(page.getByRole("button", { name: /^(Sign out|Menu)$/ })).toBeVisible();
  await expectLive(page);
}

export async function expectLive(page: Page): Promise<void> {
  await expect(page.getByRole("status").filter({ hasText: "Live updates: Live" })).toBeVisible();
  await expect(page.getByText("Starting EOMS…")).toBeHidden();
}

export async function firstPendingId(page: Page): Promise<string> {
  const response = await page.request.get("/api/requests?status=pending&pageSize=1");
  return (await response.json()).data[0].id;
}

export { expect };
