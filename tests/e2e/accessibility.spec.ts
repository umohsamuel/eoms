import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { firstPendingId, signIn } from "./helpers";

// Every page is judged in its finished state, so entrances are off unless a test asks for them.
test.use({ contextOptions: { reducedMotion: "reduce" } });

const VIEWPORTS = [
  { width: 1280, height: 800 },
  { width: 820, height: 1100 },
  { width: 375, height: 812 },
];

const PAGES: { name: string; open: (page: Page) => Promise<void> }[] = [
  {
    name: "overview",
    open: async (page) => {
      await expect(page.getByTestId("count-pending")).toHaveText("12");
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
      await expect(page.getByTestId("provider-marker")).toHaveCount(8);
      await check(page);
      await page.getByTestId("provider-PRV-01").getByRole("button").click();
      await expect(page.getByTestId("provider-PRV-01").getByText(/ to /)).toBeVisible();
    },
  },
  {
    name: "providers, and the command menu",
    open: async (page) => {
      await page.goto("/providers");
      await expect(page.getByRole("heading", { name: "Nadia Osei" })).toBeVisible();
      await check(page);
      await page.getByRole("button", { name: "Find a request" }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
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

test("the board keeps its colours when motion is reduced", async ({ page }) => {
  await signIn(page, "viewer");
  await expect(page.getByTestId("count-pending")).toHaveText("12");
  const board = page.getByRole("region", { name: "Request board" });
  const unlit = await board.evaluate((section) => {
    const sample = section.appendChild(document.createElement("i"));
    sample.style.color = "var(--unlit)";
    return getComputedStyle(sample).color;
  });
  const mostUsedColor = () =>
    board.locator("canvas").first().evaluate((canvas: HTMLCanvasElement) => {
      const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
      const counts = new Map<string, number>();
      for (let index = 0; index < data.length; index += 4) {
        if (data[index + 3] < 255) continue;
        const color = `rgb(${data[index]}, ${data[index + 1]}, ${data[index + 2]})`;
        counts.set(color, (counts.get(color) ?? 0) + 1);
      }
      return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
    });
  // Most of the board is empty places.
  await expect.poll(mostUsedColor).toBe(unlit);
});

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
