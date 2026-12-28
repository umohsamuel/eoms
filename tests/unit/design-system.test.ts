import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (pattern: string) =>
  globSync(pattern).map((path) => ({ path, text: readFileSync(path, "utf8") }));
const components = read("src/{app,components,features}/**/*.tsx");
const styles = read("src/styles/*.css");

function findAll(files: { path: string; text: string }[], pattern: RegExp): string[] {
  return files.flatMap(({ path, text }) =>
    [...text.matchAll(pattern)].map((match) => `${path}: ${match[0].trim()}`),
  );
}

/** What `src/styles/tokens.css` promises, so that one-off values do not creep back in. */
describe("the design system", () => {
  it("has files to look at", () => {
    expect(components.length).toBeGreaterThan(50);
    expect(styles.length).toBeGreaterThan(10);
  });

  it("spaces components in steps of the scale", () => {
    const steps = "(?:0|0\\.5|1|2|3|4|6|8|12|16|px|auto|gutter|inset|\\[6%\\])";
    const space = "(?:p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|gap-x|gap-y|space-x|space-y)";
    expect(findAll(components, new RegExp(`(?<=[\\s"':])-?${space}-(?!${steps}[\\s"'])[\\d[][^\\s"']*`, "g"))).toEqual([]);
  });

  it("rounds corners with the three radii, or fully", () => {
    const allowed = "(?:999px|2px|0 |var\\(--radius-(?:panel|inner|mark)\\))";
    expect(findAll(styles, new RegExp(`border-radius: (?!${allowed})[^;]+`, "g"))).toEqual([]);
    expect(findAll(components, /\brounded-(?!full|panel|inner|mark|tr-panel)[\w[]+/g)).toEqual([]);
  });

  it("names colours by what they mean, and defines them in one place", () => {
    expect(findAll(components, /#[0-9a-f]{6}\b/gi)).toEqual([]);
    const outsideTokens = styles.filter(({ path }) => !/tokens|map/.test(path));
    expect(findAll(outsideTokens, /#(?!000\b)[0-9a-f]{6}\b/gi)).toEqual([]);
  });
});
