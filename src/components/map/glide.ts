type Point = { x: number; y: number };

const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

/** Takes an element through some points at a steady speed. `null` if that is no distance at all. */
export function glideFrames(points: Point[]): Keyframe[] | null {
  const steps = points.map((point, index) => distance(points[Math.max(0, index - 1)], point));
  const total = steps.reduce((sum, step) => sum + step, 0);
  if (total === 0) return null;
  let covered = 0;
  return points.map(({ x, y }, index) => {
    covered += steps[index];
    return { transform: `translate(${x}px, ${y}px)`, offset: Math.min(1, covered / total) };
  });
}
