import AxeBuilder from "@axe-core/playwright";
import { control, expect, firstPendingId, signIn, test } from "./helpers";

test("markers and locations move without a refresh, and old events are ignored", async ({ page }) => {
  await signIn(page, "viewer", "/live");
  const row = page.getByTestId("provider-PRV-01");
  const position = row.locator("p").first();
  await expect(page.locator(".leaflet-marker-icon")).toHaveCount(8);

  const before = await position.innerText();
  await control(page, { action: "tick", count: 3 });
  await expect(position).not.toHaveText(before);
  const current = await position.innerText();

  await control(page, {
    action: "broadcast",
    event: {
      eventId: "evt-from-the-past",
      sequence: 1,
      occurredAt: "2020-01-01T00:00:00.000Z",
      entityId: "PRV-01",
      type: "provider.updated",
      changes: {
        status: "offline",
        position: { lat: 0, lng: 0 },
        lastLocationAt: "2020-01-01T00:00:00.000Z",
        activeRequestId: null,
      },
    },
  });
  await expect(page.getByTestId("feed-counters")).toContainText("1 out-of-date");
  await expect(position).toHaveText(current);
  await expect(row).not.toContainText("Offline");
});

test("resynchronises what it missed while disconnected", async ({ page }) => {
  await signIn(page, "viewer", "/live");
  const position = page.getByTestId("provider-PRV-01").locator("p").first();
  const before = await position.innerText();

  await page.getByRole("button", { name: "Pause updates" }).click();
  await expect(page.getByText("Live updates are paused.")).toBeVisible();
  await control(page, { action: "tick", count: 3 });
  await page.waitForTimeout(500);
  await expect(position).toHaveText(before);

  await page.getByRole("main").getByRole("button", { name: "Resume updates" }).click();
  // No event follows the reconnection, so the new position can only come from the API.
  await expect(position).not.toHaveText(before);
});

test("a status change elsewhere reaches an open request", async ({ page }) => {
  await signIn(page, "admin");
  const id = await firstPendingId(page);
  await page.goto(`/requests/${id}`);
  await expect(page.getByRole("button", { name: "Cancel request" })).toBeVisible();
  await expect(page.getByText("Live updates: Live")).toBeVisible();

  await control(page, { action: "set-status", id, status: "accepted" });
  await expect(page.getByRole("status").getByText("Accepted")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel request" })).toBeHidden();
});

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 375, height: 812 },
]) {
  test(`has no accessibility violations or sideways scroll at ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/login");
    const check = async () => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    };
    await check();

    await signIn(page, "admin");
    await expect(page.getByText("36 requests, page 1 of 4")).toBeVisible();
    await check();

    await page.goto(`/requests/${await firstPendingId(page)}`);
    await expect(page.locator(".leaflet-marker-icon")).toHaveCount(2);
    await check();
    await page.getByRole("button", { name: "Cancel request" }).click();
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await check();

    await page.goto("/live");
    await expect(page.locator(".leaflet-marker-icon")).toHaveCount(8);
    await check();
  });
}
