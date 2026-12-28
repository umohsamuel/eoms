import { expect, test as base, type Page } from "@playwright/test";

// The seeded test accounts, as documented in the README.
const ACCOUNTS = {
  admin: { email: "admin@example.test", password: "admin-demo-2026" },
  viewer: { email: "viewer@example.test", password: "viewer-demo-2026" },
};

/** Every test starts from fresh seed data. */
export const test = base.extend({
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

/** Goes straight to a page. The sign-in form and the page loader have tests of their own. */
export async function signIn(page: Page, role: keyof typeof ACCOUNTS, path = "/dashboard") {
  const response = await page.request.post("/api/auth/login", { data: ACCOUNTS[role] });
  expect(response.ok()).toBe(true);
  await page.addInitScript(() => sessionStorage.setItem("booted", "1"));
  await page.goto(path);
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  await expectLive(page);
}

/** The page is connected to the event stream, and the loader no longer covers it. */
export async function expectLive(page: Page): Promise<void> {
  await expect(page.getByRole("status").filter({ hasText: "Live updates: Live" })).toBeVisible();
  await expect(page.getByText("Starting EOMS…")).toBeHidden();
}

export async function firstPendingId(page: Page): Promise<string> {
  const response = await page.request.get("/api/requests?status=pending&pageSize=1");
  return (await response.json()).data[0].id;
}

export { expect };
