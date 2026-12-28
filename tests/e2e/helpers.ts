import { expect, test as base, type Page } from "@playwright/test";

// The seeded test accounts, as documented in the README.
const ACCOUNTS = {
  admin: { email: "admin@example.test", password: "admin-demo-2026" },
  viewer: { email: "viewer@example.test", password: "viewer-demo-2026" },
};

const BLANK_TILE = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

/** Every test starts from fresh seed data and never contacts the public tile server. */
export const test = base.extend({
  page: async ({ page, request }, provide) => {
    await control(page, { action: "reset" }, request);
    await page.route("https://tile.openstreetmap.org/**", (route) =>
      route.fulfill({ contentType: "image/png", body: BLANK_TILE }),
    );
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
  await page.goto(path);
  await submitLogin(page, role);
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  await expect(page.getByText("Live updates: Live")).toBeVisible();
}

export async function firstPendingId(page: Page): Promise<string> {
  const response = await page.request.get("/api/requests?status=pending&pageSize=1");
  return (await response.json()).data[0].id;
}

export { expect };
