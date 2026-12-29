import type { Page } from "@playwright/test";
import { control, expect, expectLive, firstPendingId, signIn, test } from "./helpers";

const NOWHERE = { label: "Nowhere", lat: 0, lng: 0 };

type Point = { x: number; y: number };
type Coordinates = { lat: number; lng: number };

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Web Mercator, the projection of every street map, up to its scale and origin. */
const project = ({ lat, lng }: Coordinates): Point => ({
  x: lng / 360,
  y: -Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / (2 * Math.PI),
});

/** Works out where places are on the screen, from the pins of a request. */
async function readScale(page: Page, requestId: string): Promise<(place: Coordinates) => Point> {
  const { data } = await (await page.request.get(`/api/requests/${requestId}`)).json();
  const tipOf = async (end: string) => {
    const box = (await page.getByTitle(new RegExp(`^${end}: `)).boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height };
  };
  const [a, b] = [project(data.pickup), project(data.destination)];
  const [tipA, tipB] = [await tipOf("Pickup"), await tipOf("Destination")];
  const scale = apart(tipA, tipB) / apart(a, b);
  return (place) => {
    const { x, y } = project(place);
    return { x: tipA.x + (x - a.x) * scale, y: tipA.y + (y - a.y) * scale };
  };
}

const clusterSizes = (page: Page) =>
  page
    .getByTestId("provider-cluster")
    .evaluateAll((pins) => pins.map((pin) => Number((pin as HTMLElement).dataset.count)));

/** Everyone on the map, in a group or alone. */
async function countProviders(page: Page): Promise<number> {
  const sizes = await clusterSizes(page);
  const alone = await page.getByTestId("provider-marker").count();
  return sizes.reduce((sum, size) => sum + size, alone);
}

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

test("a courier turns at the corners instead of crossing the houses", async ({ page }) => {
  await signIn(page, "viewer", "/live?provider=PRV-05");
  const marker = page.getByRole("button", { name: /^Isla Drummond, / });
  await expect(page.getByTitle(/^Destination: /)).toBeVisible();
  await page.getByRole("button", { name: "Zoom in" }).click();
  // The next stretch after these has the sharpest corner of her way.
  await control(page, { action: "tick", count: 5 });
  await page.waitForTimeout(2_300);
  const toScreen = await readScale(page, "REQ-1027");

  const watch = marker.evaluate(async (element) => {
    const seen: { x: number; y: number }[] = [];
    for (const start = performance.now(); performance.now() - start < 2_800; ) {
      await new Promise(requestAnimationFrame);
      const { x, y, width, height } = element.getBoundingClientRect();
      seen.push({ x: x + width / 2, y: y + height / 2 });
    }
    return seen;
  });
  await control(page, { action: "tick", count: 1 });
  const seen = await watch;

  const { data: providers } = await (await page.request.get("/api/providers")).json();
  const { trail } = providers.find(({ id }: { id: string }) => id === "PRV-05");
  expect(trail.length).toBeGreaterThan(3);
  for (const corner of trail.map(toScreen)) {
    expect(Math.min(...seen.map((place) => apart(place, corner)))).toBeLessThan(2.5);
  }
});

test("a courier hands over at the destination and then waits there", async ({ page }) => {
  await signIn(page, "viewer", "/live?provider=PRV-01");
  const row = page.getByTestId("provider-PRV-01");
  const position = row.getByTestId("coordinates");
  await expect(row).toContainText("Delivering to King's Cross Station", { ignoreCase: true });

  await control(page, { action: "tick", count: 36 });
  await expect(row).toContainText("Handing over at King's Cross Station", { ignoreCase: true });
  const destination = await position.innerText();

  await control(page, { action: "tick", count: 5 });
  await expect(row).toContainText("Waiting at King's Cross Station", { ignoreCase: true });
  await expect(row).toContainText("Available");
  await expect(row.getByRole("link")).toHaveCount(0);

  await control(page, { action: "tick", count: 5 });
  await expect(row).toContainText("Waiting at King's Cross Station", { ignoreCase: true });
  await expect(position).toHaveText(destination);
});

test("markers and locations move without a refresh, and old events are ignored", async ({ page }) => {
  await signIn(page, "viewer", "/live?provider=PRV-01");
  const row = page.getByTestId("provider-PRV-01");
  const position = row.getByTestId("coordinates");
  const marker = page.getByRole("button", { name: "Nadia Osei, " });
  await expect.poll(() => countProviders(page)).toBe(8);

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
        trail: [{ lat: 0, lng: 0 }],
        leg: { from: NOWHERE, to: NOWHERE, driven: 0 },
        stage: null,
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

test("providers whose markers would overlap share one, which opens on a click", async ({ page }) => {
  await signIn(page, "viewer", "/live");
  const clusters = page.getByTestId("provider-cluster");
  for (let step = 0; step < 3; step += 1) {
    await page.getByRole("button", { name: "Zoom out" }).click();
    await page.waitForTimeout(400);
  }
  await expect.poll(() => countProviders(page)).toBe(8);
  const biggest = Math.max(...(await clusterSizes(page)));
  expect(biggest).toBeGreaterThan(2);

  await clusters.filter({ hasText: String(biggest) }).first().click();
  await expect(page.locator("canvas:focus-visible")).toHaveCount(0);
  await expect.poll(async () => Math.max(0, ...(await clusterSizes(page)))).toBeLessThan(biggest);
  await expect.poll(() => countProviders(page)).toBe(8);

  // Choosing someone in the list takes them out of their group.
  await page.getByTestId("provider-PRV-01").getByRole("button").click();
  await expect(page.getByRole("button", { name: /^Nadia Osei, / })).toBeVisible();
});

test("the markers stay when the streets cannot load", async ({ page, context }) => {
  await context.route("https://tiles.openfreemap.org/**", (route) => route.abort());
  await signIn(page, "viewer", "/live");
  await expect(page.getByText("The streets did not load.")).toBeVisible();
  await expect.poll(() => countProviders(page)).toBe(8);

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
  await expect.poll(() => countProviders(page)).toBe(8);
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
  await signIn(page, "viewer", "/live?provider=PRV-01");
  const position = page.getByTestId("coordinates");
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

test.describe("on a phone", () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true });

  test("the list slides under the map, links included", async ({ page }) => {
    await signIn(page, "viewer", "/live");
    const links = page.getByRole("list", { name: "Providers" }).getByRole("link");
    await expect(links.first()).toBeVisible();
    const map = (await page.locator(".live-map").boundingBox())!;
    const link = (await links.first().boundingBox())!;
    await page.evaluate((by) => window.scrollTo(0, by), link.y - (map.y + map.height / 2));

    const under = (await links.first().boundingBox())!;
    const middle = { x: under.x + under.width / 2, y: under.y + under.height / 2 };
    expect(middle.y).toBeLessThan(map.y + map.height);
    const onTop = await page.evaluate(
      ({ x, y }) => Boolean(document.elementFromPoint(x, y)?.closest(".live-map")),
      middle,
    );
    expect(onTop).toBe(true);
  });

  test("the map on the overview opens the live map, wherever it is tapped", async ({ page }) => {
    await signIn(page, "viewer");
    const map = page.getByRole("link", { name: "Open live map" });
    await map.scrollIntoViewIfNeeded();
    await map.click({ position: { x: 20, y: 20 } });
    await expect(page).toHaveURL("/live");

    await page.goBack();
    await page.getByRole("link", { name: /Nadia Osei.*Show on the live map/ }).click();
    await expect(page).toHaveURL("/live?provider=PRV-01");
  });

  test("the menu holds the connection, the search, the theme and signing out", async ({ page }) => {
    await signIn(page, "admin");
    const open = page.getByRole("button", { name: "Menu", exact: true });
    const menu = page.getByRole("dialog", { name: "Menu" });
    await open.click();
    await expect(menu.getByText("This screen updates by itself.")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(open).toBeFocused();

    await open.click();
    const theme = menu.getByRole("button", { name: /^Use (dark|light) theme$/ });
    const before = await theme.textContent();
    await theme.click();
    await expect(theme).not.toHaveText(before!);

    await menu.getByRole("button", { name: "Find a request" }).click();
    await expect(menu).toBeHidden();
    await expect(page.getByRole("combobox")).toBeFocused();
    await page.keyboard.press("Escape");

    await open.click();
    await menu.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login/);
  });

  test("the map fills the screen and goes back, with everything still in reach", async ({ page }) => {
    await signIn(page, "viewer", "/live");
    const map = page.locator(".street-map");
    const before = (await map.boundingBox())!;
    const controls = ["Zoom in", "Zoom out", "Recentre", "Pause updates"];

    await page.getByRole("button", { name: "Full screen", exact: true }).click();
    await expect.poll(async () => (await map.boundingBox())!.width).toBeGreaterThan(before.width);
    const screen = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
    expect(await map.boundingBox()).toEqual({ x: 0, y: 0, ...screen });
    for (const name of controls) {
      await map.getByRole("button", { name }).click({ trial: true });
    }
    await map.getByTitle("About the map data").click({ trial: true });
    await page.getByTestId("provider-marker").first().click({ trial: true });

    await page.getByRole("button", { name: "Leave full screen" }).click();
    await expect.poll(() => map.boundingBox()).toEqual(before);
  });

  test("the request list shows every field and can be sorted", async ({ page }) => {
    await signIn(page, "viewer", "/requests");
    const rows = page.getByRole("table", { name: "Service requests" }).locator("[data-row]");
    const first = rows.first();
    await expect(first.getByRole("link", { name: /^REQ-/ })).toBeVisible();
    for (const column of ["customer", "provider", "status", "createdAt", "updatedAt"]) {
      const cell = (await first.locator(`[data-column="${column}"]`).boundingBox())!;
      expect(cell.width, column).toBeGreaterThan(40);
      expect(cell.x + cell.width, column).toBeLessThanOrEqual(360);
    }
    await page.getByRole("combobox", { name: "Sort" }).selectOption("Customer, A to Z");
    await expect(page).toHaveURL(/sort=customer&order=asc/);
    await expect(first).toContainText("Amelia Hart");
  });
});
