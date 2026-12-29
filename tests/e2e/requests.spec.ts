import { readFileSync } from "node:fs";
import { control, expect, expectLive, firstPendingId, signIn, submitLogin, test } from "./helpers";

test("admin signs in, finds a pending request and cancels it", async ({ page }) => {
  await page.goto("/");
  await submitLogin(page, "admin");
  await expect(page.getByText("Starting EOMS…")).toBeVisible();
  await expectLive(page);
  await expect(page.getByTestId("count-pending")).toHaveText("12");
  await expect(page.getByTestId("count-cancelled")).toHaveText("7");

  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Requests" }).click();
  await expect(page.getByText("36 requests, page 1 of 4")).toBeVisible();
  await page.getByRole("group", { name: "Status" }).getByText("Pending").click();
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
  await expect(page.getByText("Cancelled by Avery Stone")).toBeVisible();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: "Cancel request" })).toBeHidden();

  await page.getByRole("link", { name: "All requests" }).click();
  await expect(page.getByTestId("count-pending")).toHaveText("11");
  await expect(page.getByTestId("count-cancelled")).toHaveText("8");
});

test("a first visit shows the sign-in form", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByLabel("Email")).toBeInViewport();
  // To Playwright a transparent form is visible, so look at what a person would see:
  // every entrance has to finish, and nothing may stay transparent.
  const hidden = () =>
    page.locator("main").evaluate((main) => {
      const all = [...main.querySelectorAll("*")];
      return {
        paused: main.getAnimations({ subtree: true }).filter((a) => a.playState === "paused").length,
        transparent: all.filter((element) => getComputedStyle(element).opacity === "0").length,
      };
    });
  await expect.poll(hidden).toEqual({ paused: 0, transparent: 0 });
});

test("viewer cannot cancel, in the interface or through the API", async ({ page }) => {
  await signIn(page, "viewer");
  const id = await firstPendingId(page);
  await page.goto(`/requests/${id}`);
  await expect(page.getByRole("status").getByText("Pending")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel request" })).toHaveCount(0);

  const response = await page.request.post(`/api/requests/${id}/cancel`);
  expect(response.status()).toBe(403);
  await page.reload();
  await expect(page.getByRole("status").getByText("Pending")).toBeVisible();
});

test("the list recovers from a server error", async ({ page }) => {
  await signIn(page, "viewer", "/requests");
  await page.route("**/api/requests?*", (route) => route.fulfill({ status: 500, body: "{}" }));
  await page.reload();
  const alert = page.getByRole("alert").filter({ hasText: "Requests did not load" });
  await expect(alert).toBeVisible();

  await page.unroute("**/api/requests?*");
  await alert.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("36 requests, page 1 of 4")).toBeVisible();
});

test("the filtered list downloads as a CSV file, and a failure can be retried", async ({ page }) => {
  await signIn(page, "viewer", "/requests?status=cancelled");
  const { data } = await (await page.request.get("/api/requests/summary")).json();
  await page.route("**/api/requests/export?*", (route) => route.fulfill({ status: 500, json: {} }), {
    times: 1,
  });
  await page.getByRole("button", { name: "Export CSV" }).click();
  await expect(page.getByText("The export did not download")).toBeVisible();

  const started = page.waitForEvent("download");
  await page.getByRole("button", { name: "Try again" }).click();
  const download = await started;
  expect(download.suggestedFilename()).toMatch(/^requests-\d{4}-\d{2}-\d{2}\.csv$/);
  const lines = readFileSync(await download.path(), "utf8").trimEnd().split("\r\n");
  expect(lines).toHaveLength(data.cancelled + 1);
  await expect(page.getByText("The export did not download")).toBeHidden();
});

test("a filtered view survives a reload", async ({ page }) => {
  await signIn(page, "viewer", "/requests");
  await page.getByRole("searchbox").fill("REQ-101");
  await expect(page.getByText("10 requests, page 1 of 1")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("searchbox")).toHaveValue("REQ-101");
  await expect(page.getByText("10 requests, page 1 of 1")).toBeVisible();
});

test("the overview goes back in time, by hand or as a replay, and returns to now", async ({ page }) => {
  await signIn(page, "viewer");
  const pending = page.getByTestId("count-pending");
  await expect(pending).toHaveText("12");

  const time = page.getByRole("slider", { name: "Time shown" });
  await time.press("Home");
  await expect(time).toHaveAttribute("aria-valuetext", /^\d\d:\d\d, \d+ pending, \d+ accepted$/);
  await expect(page.getByText(/^Counts and charts at \d\d:\d\d$/)).toBeVisible();
  await expect(pending).not.toHaveText("12");
  await expect(page.getByTestId("count-completed")).not.toHaveText("12");
  await page.getByRole("button", { name: "Back to now" }).click();
  await expect(pending).toHaveText("12");

  await page.getByRole("button", { name: "Replay" }).click();
  await expect(pending).not.toHaveText("12");
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Back to now" }).click();
  await expect(pending).toHaveText("12");
});

test("the charts name what is under the pointer, and can be dragged back in time", async ({ page }) => {
  await signIn(page, "viewer");
  const slider = page.getByRole("slider", { name: "Time shown" });
  await slider.scrollIntoViewIfNeeded();
  const plot = (await slider.boundingBox())!;
  const middle = { x: plot.x + plot.width / 2, y: plot.y + plot.height / 2 };
  const tooltip = page.locator(".chart-tooltip");

  await page.mouse.move(middle.x, middle.y);
  await expect(tooltip).toContainText(/^\d\d:\d\d\d+Pending\d+Accepted$/);
  await page.mouse.down();
  await expect(page.getByText(/^Counts and charts at/)).toBeVisible();
  const before = await slider.getAttribute("aria-valuetext");
  await page.mouse.move(middle.x - 80, middle.y, { steps: 4 });
  await page.mouse.up();
  await expect(slider).not.toHaveAttribute("aria-valuetext", before!);

  const columns = page.getByRole("img", { name: /^When requests came in: / });
  const box = (await columns.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await expect(tooltip).toContainText(/^\d\d:\d\d to \d\d:\d\d/);
});

test("a status card opens the requests that it counts", async ({ page }) => {
  await signIn(page, "viewer");
  await page.getByRole("link", { name: /^Pending 12 Longest wait \d+ min$/ }).click();
  await expect(page).toHaveURL("/requests?status=pending");
  await expect(page.getByText("12 requests, page 1 of 2")).toBeVisible();
});

test("any request is a few keystrokes away", async ({ page }) => {
  await signIn(page, "viewer");
  const id = await firstPendingId(page);
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByRole("combobox", { name: "Find a request or page" }).fill(id.toLowerCase());
  await expect(page.getByRole("option", { name: id })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`/requests/${id}$`));
  await expect(page.getByRole("heading", { name: id })).toBeVisible();
});

test("a page that breaks leaves the rest of the app working, and recovers", async ({ page }) => {
  await signIn(page, "viewer");
  const list = "**/api/requests?*";
  const meta = { page: 1, pageSize: 10, totalItems: 1, totalPages: 1 };
  await page.route(list, (route) => route.fulfill({ json: { data: [{}], meta } }));
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: /^Requests/ }).click();
  await expect(page.getByRole("heading", { name: "This page stopped working" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();

  await page.unroute(list);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("table", { name: "Service requests" }).getByRole("row")).toHaveCount(11);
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

test("the audit trail says who changed what, and can be narrowed down", async ({ page }) => {
  await signIn(page, "admin");
  const trail = page.getByRole("table", { name: "Audit trail" });
  const changes = trail.getByRole("row").filter({ has: page.getByRole("link") });
  await expect(changes).toHaveCount(8);
  await page.getByRole("button", { name: "Show more" }).click();
  await expect(changes).toHaveCount(16);

  await page.getByRole("combobox", { name: "Show" }).selectOption("cancelled");
  await expect(changes).toHaveCount(7);
  await expect(changes.first()).toContainText("Avery Stone Operations Admin");

  const id = await firstPendingId(page);
  expect((await page.request.post(`/api/requests/${id}/cancel`)).status()).toBe(200);
  await expect(changes.first()).toContainText(id);
  await expect(changes).toHaveCount(8);
});
