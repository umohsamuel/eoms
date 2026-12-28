/**
 * Takes the pictures that the app ships from the app itself, so that they always match it.
 *
 *   npm run dev                      in one terminal
 *   node scripts/build-images.mjs    in another
 */
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const APP = process.env.APP_URL ?? "http://localhost:3000";
const ACCOUNT = { email: "viewer@example.test", password: "viewer-demo-2026" };

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });

/** The live map in dark mode, without the rest of the page. */
async function photographMap({ width, height, scale, file, quality }) {
  const page = await browser.newPage({
    baseURL: APP,
    colorScheme: "dark",
    viewport: { width, height },
    deviceScaleFactor: scale,
  });
  await page.request.post("/api/auth/login", { data: ACCOUNT });
  await page.addInitScript(() => sessionStorage.setItem("booted", "1"));
  await page.goto("/live");
  await page.addStyleTag({
    content: `
      .live-map { position: fixed !important; inset: 0; z-index: 9999; height: auto !important; border-radius: 0 !important; }
      .live-map .street-map > :not(:first-child), nextjs-portal { display: none !important; }
    `,
  });
  await page.waitForSelector('[data-streets="shown"]');
  await page.waitForTimeout(3_000);
  const devtools = await page.context().newCDPSession(page);
  const { data } = await devtools.send("Page.captureScreenshot", { format: "webp", quality });
  writeFileSync(file, Buffer.from(data, "base64"));
  await page.close();
}

await photographMap({
  width: 850,
  height: 900,
  scale: 2,
  quality: 72,
  file: "src/features/auth/london.webp",
});

await browser.close();
