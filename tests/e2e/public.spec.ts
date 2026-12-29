import type { Page } from "@playwright/test";
import { expect, testWithoutReset as test } from "./helpers";

test("a signed-out visitor is redirected before anything is rendered", async ({ request }) => {
  const destinations = {
    "/": "/login",
    "/dashboard": "/login?next=%2Fdashboard",
    "/requests?status=pending": "/login?next=%2Frequests%3Fstatus%3Dpending",
  };
  for (const [path, destination] of Object.entries(destinations)) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect([response.status(), response.headers().location]).toEqual([307, destination]);
  }
});

test("search engines and language models learn about the public page", async ({ request }) => {
  const read = async (path: string) => (await request.get(path)).text();

  const robots = await read("/robots.txt");
  expect(robots).toContain("Disallow: /dashboard");
  expect(robots).toMatch(/^Sitemap: http.+\/sitemap\.xml$/m);

  const addresses = (await read("/sitemap.xml")).match(/<loc>.*<\/loc>/g);
  expect(addresses).toEqual([expect.stringMatching(/\/login<\/loc>$/)]);

  const summary = await read("/llms.txt");
  expect(summary).toMatch(/^# EOMS\n\n> /);
  expect(await read("/llm.txt")).toBe(summary);
});

test("a shared link has a title, a description and a picture", async ({ page, request }) => {
  await page.goto("/login?next=%2Fdashboard");
  await expect(page).toHaveTitle("Sign in · EOMS");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/login$/);

  const tag = (name: string) => page.locator(`meta[property="og:${name}"]`).getAttribute("content");
  expect(await tag("title")).toBe("EOMS · Operations dashboard");
  expect(await tag("description")).toContain("Manage service requests");
  expect(await tag("image:alt")).toContain("map");

  const { pathname, search } = new URL((await tag("image"))!);
  const picture = await request.get(pathname + search);
  expect(picture.headers()["content-type"]).toBe("image/jpeg");
});

test("the app can be installed, with icons that exist", async ({ request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest).toMatchObject({ short_name: "EOMS", start_url: "/dashboard" });
  expect(manifest.icons).toHaveLength(3);
  for (const { src, type } of manifest.icons) {
    expect((await request.get(src)).headers()["content-type"]).toBe(type);
  }
});

test.describe("the map next to the sign-in form", () => {
  /** Nothing but land passes here in the first seconds, so only the pointer changes the dots. */
  const POINT = { x: 320, y: 200 };

  /** How many pixels are painted in a small square around the point. */
  const inkAtPoint = (page: Page) =>
    page.locator("canvas").evaluate((canvas: HTMLCanvasElement, { x, y }) => {
      const { data } = canvas.getContext("2d")!.getImageData(x - 40, y - 40, 80, 80);
      return data.filter((value, index) => index % 4 === 3 && value > 0).length;
    }, POINT);

  test("grows its dots under the pointer, and lets them shrink again", async ({ page }) => {
    await page.goto("/login", { waitUntil: "networkidle" });
    const before = await inkAtPoint(page);
    expect(before).toBeGreaterThan(0);

    await page.locator("canvas").hover({ position: POINT });
    await expect.poll(() => inkAtPoint(page)).toBeGreaterThan(before * 2);

    await page.getByLabel("Email").hover();
    await expect.poll(() => inkAtPoint(page)).toBeLessThan(before * 1.1);
  });

  test.describe("with less motion", () => {
    test.use({ contextOptions: { reducedMotion: "reduce" } });

    test("stands still", async ({ page }) => {
      const picture = () =>
        page.locator("canvas").evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
      await page.goto("/login", { waitUntil: "networkidle" });
      const before = await picture();

      await page.locator("canvas").hover({ position: POINT });
      await page.waitForTimeout(500);
      expect((await picture()) === before).toBe(true);
    });
  });
});
