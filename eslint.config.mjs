import { readdirSync } from "node:fs";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const SHARED = ["components", "constants", "hooks", "lib", "realtime", "schemas", "services", "types"];
const inSource = (folder) => `./src/${folder}`;

/** The dependency rule: app -> features -> shared code, never the other way round. */
const boundaries = [
  ...readdirSync("src/features").map((feature) => ({
    target: inSource(`features/${feature}`),
    from: inSource("features"),
    except: [`./${feature}`],
    message: "Features do not import each other. Move what they share to src/components or src/hooks.",
  })),
  {
    target: SHARED.map(inSource),
    from: [inSource("features"), inSource("app")],
    message: "Shared code does not know about features or pages.",
  },
  {
    target: inSource("features"),
    from: inSource("app"),
    message: "Pages use features, not the other way round.",
  },
  {
    target: [...SHARED, "features"].map(inSource),
    from: inSource("server"),
    message: "Browser code reaches the server through src/services.",
  },
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: { "import/no-restricted-paths": ["error", { zones: boundaries }] },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/services/**", "src/components/map/**", "src/components/charts/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        { name: "axios", message: "Add a function to src/services and call that." },
        { name: "recharts", message: "Use the components in src/components/charts." },
        { name: "maplibre-gl", message: "Use the components in src/components/map." },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "test-results/**",
    "playwright-report/**",
  ]),
]);

export default eslintConfig;
