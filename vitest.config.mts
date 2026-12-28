import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path("./src"),
      // The real package throws outside a React Server Components build.
      "server-only": path("./tests/unit/server-only-stub.ts"),
    },
  },
  test: {
    env: { API_LATENCY_MS: "0", SIMULATOR: "off" },
    projects: [
      {
        extends: true,
        test: { name: "server", environment: "node", include: ["tests/unit/**/*.test.ts"] },
      },
      {
        extends: true,
        test: {
          name: "ui",
          environment: "jsdom",
          include: ["tests/unit/**/*.test.tsx"],
          setupFiles: ["tests/unit/setup-ui.ts"],
        },
      },
    ],
  },
});
