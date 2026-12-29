import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { firstPendingId, signIn, testWithoutReset as test } from "./helpers";

// Every page is judged in its finished state, so entrances are off unless a test asks for them.
test.use({ contextOptions: { reducedMotion: "reduce" } });

const VIEWPORTS = [
  { width: 1280, height: 800 },
  { width: 820, height: 1100 },
  { width: 375, height: 812 },
];

const PAGES: { name: string; open: (page: Page) => Promise<void> }[] = [
  {
    name: "overview, and the same with its tables open at an earlier moment",
    open: async (page) => {
      await expect(page.getByTestId("count-pending")).toHaveText("12");
      await check(page);
      await page.getByRole("slider", { name: "Time shown" }).press("Home");
      for (const table of await page.getByText("Show as a table").all()) await table.click();
      await expect(page.getByRole("table")).toHaveCount(3);
    },
  },
  {
    name: "requests",
    open: async (page) => {
      await page.goto("/requests");
      await expect(page.getByText("36 requests, page 1 of 4")).toBeVisible();
    },
  },
  {
    name: "request details, and the dialog to cancel",
    open: async (page) => {
      await page.goto(`/requests/${await firstPendingId(page)}`);
      await expect(page.getByText("Pickup", { exact: true })).toBeVisible();
      await check(page);
      await page.getByRole("button", { name: "Cancel request" }).click();
      await expect(page.getByRole("alertdialog")).toBeVisible();
    },
  },
  {
    name: "live map, with a provider selected",
    open: async (page) => {
      await page.goto("/live");
      await expect(page.getByTestId("provider-marker").first()).toBeVisible();
      await check(page);
      await page.getByTestId("provider-PRV-01").getByRole("button").click();
      await expect(page.getByText("Furniture move for Beatriz Sousa")).toBeVisible();
    },
  },
  {
    name: "providers, and the command menu",
    open: async (page) => {
      await page.goto("/providers");
      await expect(page.getByRole("heading", { name: "Nadia Osei" })).toBeVisible();
      await check(page);
      const menu = page.getByRole("button", { name: "Menu", exact: true });
      if (await menu.isVisible()) {
        await menu.click();
        await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
        await check(page);
      }
      await page.getByRole("button", { name: "Find a request" }).click();
      await expect(page.getByRole("dialog", { name: "Find a request or page" })).toBeVisible();
    },
  },
];

async function check(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
  await expectNoSidewaysScroll(page);
}

async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const excess = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(excess, `${page.url()} scrolls sideways`).toBeLessThanOrEqual(0);
}

for (const colorScheme of ["light", "dark"] as const) {
  for (const viewport of VIEWPORTS) {
    test.describe(`${colorScheme}, ${viewport.width}px`, () => {
      test.use({ colorScheme, viewport });

      test("sign in", async ({ page }) => {
        await page.goto("/login");
        await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
        await check(page);
      });

      for (const { name, open } of PAGES) {
        test(name, async ({ page }) => {
          await signIn(page, "admin");
          await open(page);
          await check(page);
        });
      }
    });
  }
}

test.describe("with motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  for (const viewport of VIEWPORTS) {
    test(`nothing slides out of a ${viewport.width}px wide page`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await signIn(page, "viewer");
      const id = await firstPendingId(page);
      for (const path of ["/dashboard", "/requests", `/requests/${id}`, "/live", "/providers"]) {
        await page.goto(path);
        await expect(page.getByRole("main").getByRole("heading").first()).toBeVisible();
        await expect(page.locator(".loading")).toHaveCount(0);
        await expectNoSidewaysScroll(page);
      }
    });
  }
});
