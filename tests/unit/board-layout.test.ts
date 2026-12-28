import { describe, expect, it } from "vitest";
import { discPosition, groupEdges, layoutBoard } from "@/lib/board-layout";

/** As short as the board gets, on a phone. */
const HEIGHT = 176;
const MAX_PITCH = 32;

describe("layoutBoard", () => {
  // From a phone to a wide screen, and from one request to all the simulator ever makes.
  const cases = [280, 640, 1080, 1700].flatMap((width) =>
    [
      [12, 5, 12, 7],
      [1, 0, 0, 0],
      [14, 8, 340, 38],
    ].map((sizes) => ({ width, sizes })),
  );

  it.each(cases)("gives every disc its own place at $width px for $sizes", ({ width, sizes }) => {
    const layout = layoutBoard([sizes], width, HEIGHT, MAX_PITCH);
    const places = sizes.flatMap((size, group) =>
      Array.from({ length: size }, (_, index) => discPosition(layout, sizes.length, group, index)),
    );
    const radius = layout.pitch / 2;
    for (const { x, y } of places) {
      expect(x).toBeGreaterThanOrEqual(radius - 0.001);
      expect(x).toBeLessThanOrEqual(width - radius + 0.001);
      expect(y).toBeGreaterThanOrEqual(radius - 0.001);
      expect(y).toBeLessThanOrEqual(HEIGHT - radius + 0.001);
    }
    expect(new Set(places.map(({ x, y }) => `${x.toFixed(2)} ${y.toFixed(2)}`)).size).toBe(
      places.length,
    );
  });

  it("chooses one spacing that suits every arrangement, so regrouping never rescales", () => {
    const roomy = [3, 3];
    const crowded = [2, 90, 2, 2, 2, 2];
    const both = layoutBoard([roomy, crowded], 640, HEIGHT, MAX_PITCH);
    expect(both).toEqual(layoutBoard([crowded, roomy], 640, HEIGHT, MAX_PITCH));
    expect(both.pitch).toBeLessThan(layoutBoard([roomy], 640, HEIGHT, MAX_PITCH).pitch);
  });

  it("leaves a gap between neighbouring groups", () => {
    const layout = layoutBoard([[12, 5, 12, 7]], 1080, HEIGHT, MAX_PITCH);
    const edges = groupEdges(layout, 4);
    edges.slice(1).forEach(({ left }, index) => {
      expect(left - (edges[index].left + edges[index].width)).toBeCloseTo(layout.pitch);
    });
  });
});
