import { defineConfig, devices } from "@playwright/test";

/** The mock API keeps its state in memory, so each spec file gets a server of its own. */
const SUITES = [
  { name: "requests", port: 3100 },
  { name: "live", port: 3101 },
  { name: "accessibility", port: 3102 },
  { name: "public", port: 3103 },
];

export default defineConfig({
  testDir: "tests/e2e",
  workers: process.env.CI ? SUITES.length : 6,
  timeout: 30_000,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    channel: process.env.PLAYWRIGHT_CHANNEL,
    // The map needs WebGL, which machines without a graphics card have to do in software.
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
    actionTimeout: 8_000,
    trace: "retain-on-failure",
  },
  projects: SUITES.map(({ name, port }) => ({
    name,
    testMatch: `${name}.spec.ts`,
    fullyParallel: name === "accessibility",
    use: { baseURL: `http://localhost:${port}` },
  })),
  webServer: SUITES.map(({ port }) => ({
    command: `npx next start -p ${port}`,
    url: `http://localhost:${port}/login`,
    reuseExistingServer: false,
    env: { SIMULATOR: "off", E2E_TEST_CONTROLS: "1", API_LATENCY_MS: "50" },
  })),
});
