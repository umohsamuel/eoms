export const MAX_RADIUS = 6;
const MIN_RADIUS = 3;

export type Swarm = {
  radius: number;
  /** How far each disc sits from the middle of its row, in the order given. */
  offsets: number[][];
};

/**
 * Moves discs that would overlap up or down, as little as possible, until each
 * can be seen. `rows` holds the ascending x of every disc. All rows share one
 * disc size: the largest at which everything fits.
 */
export function layoutSwarm(rows: number[][], height: number): Swarm {
  for (let radius = MAX_RADIUS; ; radius -= 0.5) {
    const offsets = rows.map((row) => spread(row, radius, height));
    if (radius <= MIN_RADIUS || offsets.every((row) => !row.includes(null))) {
      return { radius, offsets: offsets.map((row) => row.map((offset) => offset ?? 0)) };
    }
  }
}

/** Null where a disc has no free place. */
function spread(row: number[], radius: number, height: number): (number | null)[] {
  const reach = height / 2 - radius;
  const offsets: (number | null)[] = [];
  row.forEach((x, index) => {
    const isFree = (y: number) => {
      for (let other = index - 1; other >= 0 && x - row[other] < radius * 2; other -= 1) {
        const offset = offsets[other];
        if (offset !== null && Math.hypot(x - row[other], y - offset) < radius * 2) return false;
      }
      return true;
    };
    let free: number | null = null;
    for (let distance = 0; distance <= reach && free === null; distance += 1) {
      free = [distance, -distance].find(isFree) ?? null;
    }
    offsets.push(free);
  });
  return offsets;
}
