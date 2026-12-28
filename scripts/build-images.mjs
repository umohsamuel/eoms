/**
 * Makes the app's pictures and icons from the app itself, so that they always match it.
 *
 *   npm run dev                           in one terminal
 *   node scripts/build-images.mjs         in another, for all of them
 *   node scripts/build-images.mjs share   for one: login, share or icons
 */
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const APP = process.env.APP_URL ?? "http://localhost:3000";
const ACCOUNT = { email: "viewer@example.test", password: "viewer-demo-2026" };
const HEADLINE = ["Who is waiting.", "Who is on the way."];

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });

/** The live map in dark mode, without its controls. `place` is where it goes on the page. */
async function openMap({ width, height, scale, place }) {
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
      .live-map { position: fixed !important; z-index: 9999; height: auto !important; ${place} }
      .live-map .street-map > :not(:first-child), nextjs-portal { display: none !important; }
    `,
  });
  await page.waitForSelector('[data-streets="shown"]');
  return page;
}

async function login() {
  const page = await openMap({
    width: 850,
    height: 900,
    scale: 2,
    place: "inset: 0; border-radius: 0 !important;",
  });
  await page.waitForTimeout(3_000);
  const devtools = await page.context().newCDPSession(page);
  const { data } = await devtools.send("Page.captureScreenshot", { format: "webp", quality: 72 });
  writeFileSync("src/features/auth/london.webp", Buffer.from(data, "base64"));
}

/** The picture that chats and social networks show next to a link. */
async function share() {
  const page = await openMap({
    width: 1200,
    height: 630,
    scale: 1,
    place: "inset: 24px 24px 24px 540px; border-radius: 40px !important;",
  });
  await page.evaluate((lines) => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `<div class="share-card">
        <div class="board">
          ${document.querySelector(".rail-mark svg").outerHTML}
          <p class="display">${lines.join("<br>")}</p>
        </div>
      </div>
      <small class="share-credit">© OpenStreetMap contributors, OpenMapTiles, OpenFreeMap</small>`,
    );
  }, HEADLINE);
  await page.addStyleTag({
    content: `
      .share-card { position: fixed; inset: 0; z-index: 9998; background: var(--ground); }
      .share-card .board {
        position: absolute; inset: 24px auto 24px 24px; width: 496px; padding: 48px;
        display: flex; flex-direction: column; justify-content: space-between; border-radius: 40px;
      }
      .share-card svg { height: 72px !important; width: fit-content; color: var(--ink); }
      .share-card .display { font-size: 74px; }
      .share-credit {
        position: fixed; right: 44px; bottom: 44px; z-index: 10000; padding: 4px 12px;
        border-radius: 99px; background: var(--ground); color: var(--ink-soft); font-size: 14px;
      }
    `,
  });
  await page.waitForTimeout(3_000);
  await page.screenshot({ path: "src/app/opengraph-image.jpg", type: "jpeg", quality: 86 });
}

/** Every size of icon that browsers, phones and installed apps ask for, from `icon.svg`. */
async function icons() {
  const svg = readFileSync("src/app/icon.svg", "utf8");
  const square = svg.replace(' rx="8"', "");
  // Android cuts these to a shape of its own, so the letter stays well inside.
  const maskable = square.replace(/(<\/?)svg/g, "$1symbol").replace("<symbol", '<symbol id="icon"');
  const page = await browser.newPage();
  const draw = async (source, size) => {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>body { margin: 0 } svg { display: block; width: 100vw }</style>${source}`);
    return page.screenshot({ omitBackground: true });
  };

  writeFileSync("src/app/apple-icon.png", await draw(square, 180));
  writeFileSync("public/icons/icon-192.png", await draw(svg, 192));
  writeFileSync("public/icons/icon-512.png", await draw(svg, 512));
  writeFileSync(
    "public/icons/maskable-512.png",
    await draw(
      `<svg viewBox="0 0 32 32">${maskable}<rect width="32" height="32" fill="#143329"/>
       <use href="#icon" x="4.5" y="4.5" width="23" height="23"/></svg>`,
      512,
    ),
  );
  const small = [];
  for (const size of [16, 32, 48]) small.push({ size, png: await draw(svg, size) });
  writeFileSync("src/app/favicon.ico", toIco(small));
}

/** An .ico file is a list of sizes and offsets, followed by the pictures themselves. */
function toIco(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, png }, index) => {
    const entry = 6 + 16 * index;
    header.writeUInt8(size, entry);
    header.writeUInt8(size, entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...images.map(({ png }) => png)]);
}

const pictures = { login, share, icons };
const chosen = process.argv.slice(2);
for (const name of chosen.length > 0 ? chosen : Object.keys(pictures)) await pictures[name]();
await browser.close();
