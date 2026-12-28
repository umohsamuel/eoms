import { control, expect, firstPendingId, signIn, submitLogin, test } from "./helpers";

test("admin signs in, finds a pending request and cancels it", async ({ page }) => {
  await signIn(page, "admin");
  await expect(page.getByTestId("count-pending")).toHaveText("12");
  await expect(page.getByTestId("count-cancelled")).toHaveText("7");

  await page.getByRole("combobox", { name: "Status" }).selectOption("pending");
  await expect(page.getByText("12 requests, page 1 of 2")).toBeVisible();
  const link = page.getByRole("table").getByRole("link").first();
  const id = await link.innerText();
  await link.click();

  await expect(page.getByRole("heading", { name: id })).toBeVisible();
  await expect(page.getByText("Pickup", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Cancel request" }).click();
  const dialog = page.getByRole("alertdialog");
  await dialog.getByRole("button", { name: "Cancel request" }).click();

  await expect(page.getByText(`Request ${id} was cancelled.`)).toBeVisible();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: "Cancel request" })).toBeHidden();

  await page.getByRole("link", { name: "All requests" }).click();
  await expect(page.getByTestId("count-pending")).toHaveText("11");
  await expect(page.getByTestId("count-cancelled")).toHaveText("8");
});

test("viewer cannot cancel, in the interface or through the API", async ({ page }) => {
  await signIn(page, "viewer");
  const id = await firstPendingId(page);
  await page.goto(`/requests/${id}`);
  await expect(page.getByText("You have read-only access.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel request" })).toHaveCount(0);

  const response = await page.request.post(`/api/requests/${id}/cancel`);
  expect(response.status()).toBe(403);
  await page.reload();
  await expect(page.getByRole("status").getByText("Pending")).toBeVisible();
});

test("the list recovers from a server error", async ({ page }) => {
  await signIn(page, "viewer");
  await page.route("**/api/requests?*", (route) => route.fulfill({ status: 500, body: "{}" }));
  await page.reload();
  const alert = page.getByRole("alert").filter({ hasText: "Requests did not load" });
  await expect(alert).toBeVisible();

  await page.unroute("**/api/requests?*");
  await alert.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("36 requests, page 1 of 4")).toBeVisible();
});

test("a filtered view survives a reload", async ({ page }) => {
  await signIn(page, "viewer");
  await page.getByRole("searchbox").fill("REQ-101");
  await expect(page.getByText("10 requests, page 1 of 1")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("searchbox")).toHaveValue("REQ-101");
  await expect(page.getByText("10 requests, page 1 of 1")).toBeVisible();
});

test("an expired session returns to the same page after signing in again", async ({ page }) => {
  await signIn(page, "admin");
  const id = await firstPendingId(page);
  await page.goto(`/requests/${id}`);
  await page.getByRole("button", { name: "Cancel request" }).click();
  await control(page, { action: "expire-sessions" });
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancel request" }).click();

  await expect(page.getByText("Your session expired.")).toBeVisible();
  await submitLogin(page, "admin");
  await expect(page).toHaveURL(new RegExp(`/requests/${id}$`));
  await expect(page.getByRole("status").getByText("Pending")).toBeVisible();
});

test("signing out protects the pages again", async ({ page }) => {
  await signIn(page, "viewer");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByLabel("Password")).toBeVisible();
  await page.goto("/live");
  await expect(page).toHaveURL(/\/login\?next=%2Flive$/);
});
