import type { Page } from "@playwright/test";
import { control, expect, expectLive, firstPendingId, signIn, test } from "./helpers";

async function dragMap(page: Page, x: number, y: number, midway?: () => Promise<void>) {
  const map = page.getByRole("region", { name: "Map of provider locations" });
  const box = (await map.boundingBox())!;
  const from = { x: box.x + box.width * 0.4, y: box.y + box.height * 0.75 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + x, from.y + y, { steps: 6 });
  await midway?.();
  // Letting go while the mouse still moves would throw the map further.
  await page.waitForTimeout(250);
  await page.mouse.up();
}

test("markers and locations move without a refresh, and old events are ignored", async ({ page }) => {
  await signIn(page, "viewer", "/live");
  const row = page.getByTestId("provider-PRV-01");
  const position = row.locator("p").first();
  const marker = page.getByRole("button", { name: "Nadia Osei, " });
  await expect(page.getByTestId("provider-marker")).toHaveCount(8);

  const before = await position.innerText();
  const placeBefore = await marker.boundingBox();
  await control(page, { action: "tick", count: 3 });
  await expect(position).not.toHaveText(before);
  await expect.poll(() => marker.boundingBox()).not.toEqual(placeBefore);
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

test("the map can be dragged and zoomed, and finds its way back", async ({ page }) => {
  await signIn(page, "viewer", "/live");
  const marker = page.getByRole("button", { name: /^Tom Ashworth, / });
  const start = (await marker.boundingBox())!;
  /** How far the marker is from where it should be. */
  const distanceFrom = async (x: number, y: number) => {
    const box = (await marker.boundingBox())!;
    return Math.hypot(box.x - x, box.y - y);
  };

  await dragMap(page, 120, -60);
  await expect.poll(() => distanceFrom(start.x + 120, start.y - 60)).toBeLessThan(2);

  await page.mouse.wheel(0, -600);
  await expect.poll(() => distanceFrom(start.x + 120, start.y - 60)).toBeGreaterThan(20);

  await page.getByRole("button", { name: "Recentre" }).click();
  await expect.poll(() => distanceFrom(start.x, start.y)).toBeLessThan(2);
});

test("the markers stay when the streets cannot load", async ({ page, context }) => {
  await context.route("https://tiles.openfreemap.org/**", (route) => route.abort());
  await signIn(page, "viewer", "/live");
  await expect(page.getByText("The streets did not load.")).toBeVisible();
  await expect(page.getByTestId("provider-marker")).toHaveCount(8);

  await context.unroute("https://tiles.openfreemap.org/**");
  await context.route("https://tiles.openfreemap.org/**", (route) =>
    route.fulfill({ json: { version: 8, sources: {}, layers: [] } }),
  );
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("The streets did not load.")).toBeHidden();
});

test("a provider can be opened on the map from the roster", async ({ page }) => {
  await signIn(page, "viewer", "/providers");
  await page.getByRole("link", { name: "Show on map: Nadia Osei" }).click();
  await expect(page).toHaveURL("/live?provider=PRV-01");
  await expect(page.getByRole("button", { name: "Nadia Osei, " })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("a courier under way stays on course while the map is dragged", async ({ page }) => {
  await signIn(page, "viewer", "/live");
  const place = async (name: string) =>
    (await page.getByRole("button", { name: `${name}, ` }).boundingBox())!;
  const course = async () => {
    const [courier, parked] = [await place("Nadia Osei"), await place("Tom Ashworth")];
    return { x: courier.x - parked.x, y: courier.y - parked.y };
  };
  const apart = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    Math.hypot(a.x - b.x, a.y - b.y);
  await expect(page.getByTestId("provider-marker")).toHaveCount(8);
  const start = await course();

  await control(page, { action: "tick", count: 1 });
  await expect.poll(async () => apart(await course(), start)).toBeGreaterThan(0.2);
  const underWay = await course();
  await dragMap(page, 90, -40, async () => {
    expect(apart(await course(), underWay)).toBeLessThan(12);
  });

  await page.waitForTimeout(2_200);
  const arrived = await course();
  await dragMap(page, -90, 40);
  // The map rounds each marker to a whole pixel when it comes to rest.
  expect(apart(await course(), arrived)).toBeLessThan(2);
});

test("pages at rest leave the browser alone", async ({ page, context }) => {
  await signIn(page, "viewer");
  await context.addInitScript(() => sessionStorage.setItem("booted", "1"));
  const paths = ["/dashboard", "/requests", `/requests/${await firstPendingId(page)}`, "/live", "/providers"];
  const work = await Promise.all(
    paths.map(async (path) => {
      const tab = await context.newPage();
      await tab.goto(path);
      await expectLive(tab);
      await tab.waitForTimeout(4_000);
      return tab.evaluate(async () => {
        const original = window.requestAnimationFrame;
        let frames = 0;
        window.requestAnimationFrame = (callback) => {
          frames += 1;
          return original(callback);
        };
        await new Promise((resolve) => setTimeout(resolve, 1_000));
        // Finished animations that hold their last frame keep each element in a GPU layer.
        const held = document
          .getAnimations()
          .filter(({ timeline, playState }) => timeline === document.timeline && playState === "finished");
        return { page: location.pathname, frameLoop: frames > 20, held: held.length };
      });
    }),
  );
  expect(work).toEqual(paths.map((path) => ({ page: path, frameLoop: false, held: 0 })));
});

test("resynchronises what it missed while disconnected", async ({ page }) => {
  await signIn(page, "viewer", "/live");
  const position = page.getByTestId("provider-PRV-01").locator("p").first();
  const before = await position.innerText();

  await page.getByRole("button", { name: "Pause updates" }).click();
  await expect(page.getByText("Live updates are paused.")).toBeVisible();
  await expect(page.getByText("This screen stands still until you resume.")).toBeVisible();
  await control(page, { action: "tick", count: 3 });
  await page.waitForTimeout(500);
  await expect(position).toHaveText(before);

  await page.getByRole("main").getByRole("button", { name: "Resume updates" }).click();
  await expect(position).not.toHaveText(before);
});

test("a status change elsewhere reaches an open request and the overview", async ({ page }) => {
  await signIn(page, "admin");
  const id = await firstPendingId(page);
  await expect(page.getByTestId("count-accepted")).toHaveText("5");
  await control(page, { action: "set-status", id, status: "accepted" });
  await expect(page.getByTestId("count-accepted")).toHaveText("6", { timeout: 2_000 });

  const next = await firstPendingId(page);
  await page.goto(`/requests/${next}`);
  await expect(page.getByRole("button", { name: "Cancel request" })).toBeVisible();
  await expectLive(page);

  await control(page, { action: "set-status", id: next, status: "accepted" });
  await expect(page.getByRole("status").getByText("Accepted")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel request" })).toBeHidden();
});
