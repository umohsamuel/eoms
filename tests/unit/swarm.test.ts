import { describe, expect, it } from "vitest";
import { layoutSwarm, MAX_RADIUS } from "@/lib/swarm";

const HEIGHT = 62;
/** Most waits fall in the same third of the axis and a few run long, as in the real chart. */
const row = (count: number, width: number) =>
  Array.from({ length: count }, (_, index) => index / count).map(
    (share) => width * (share < 0.9 ? 0.15 + share / 3 : share),
  );

describe("layoutSwarm", () => {
  it.each([5, 16, 40])("shows each of %i discs in a row in full", (count) => {
    const x = row(count, 500);
    const { radius, offsets } = layoutSwarm([x], HEIGHT);
    offsets[0].forEach((y, index) => {
      expect(Math.abs(y) + radius).toBeLessThanOrEqual(HEIGHT / 2);
      for (let other = 0; other < index; other += 1) {
        const apart = Math.hypot(x[index] - x[other], y - offsets[0][other]);
        expect(apart).toBeGreaterThanOrEqual(radius * 2);
      }
    });
  });

  it("uses one size for all rows, set by the most crowded", () => {
    const quiet = layoutSwarm([row(5, 500)], HEIGHT);
    const crowded = row(60, 250);
    const both = layoutSwarm([row(5, 500), crowded], HEIGHT);
    expect(quiet.radius).toBe(MAX_RADIUS);
    expect(both.radius).toBe(layoutSwarm([crowded], HEIGHT).radius);
    expect(both.radius).toBeLessThan(MAX_RADIUS);
  });
});
