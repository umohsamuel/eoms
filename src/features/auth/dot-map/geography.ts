import type { Coordinates } from "@/types/geo";

/** Where the grid starts and how big a cell is, in Web Mercator. Set by `build-map-data.mjs`. */
const ORIGIN_X = 0.49894444444444447;
const ORIGIN_Y = 0.33200000515036654;
const CELL = 0.0000027356902356901796;
const ROAD_UNITS = 8;

const WATER = 1;
const PARK = 2;

export type GridPoint = { x: number; y: number };
export type Road = { major: boolean; points: Float32Array };
export type Geography = {
  water: Coverage;
  parks: Coverage;
  roads: Road[];
};

export function toGrid({ lat, lng }: Coordinates): GridPoint {
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360 - ORIGIN_X) / CELL,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI) - ORIGIN_Y) / CELL,
  };
}

/** Answers how much of any square is covered, in the same time for every size: a summed-area table. */
class Coverage {
  private readonly totals: Uint32Array;

  constructor(
    private readonly columns: number,
    private readonly rows: number,
    cells: Uint8Array,
    kind: number,
  ) {
    const stride = columns + 1;
    this.totals = new Uint32Array(stride * (rows + 1));
    for (let row = 0; row < rows; row += 1) {
      let sum = 0;
      for (let column = 0; column < columns; column += 1) {
        if (cells[row * columns + column] === kind) sum += 1;
        this.totals[(row + 1) * stride + column + 1] = this.totals[row * stride + column + 1] + sum;
      }
    }
  }

  around(x: number, y: number, size: number): number {
    const half = size / 2;
    const covered =
      this.totalTo(x + half, y + half) -
      this.totalTo(x - half, y + half) -
      this.totalTo(x + half, y - half) +
      this.totalTo(x - half, y - half);
    return covered / (size * size);
  }

  private totalTo(x: number, y: number): number {
    const cx = Math.min(this.columns, Math.max(0, x));
    const cy = Math.min(this.rows, Math.max(0, y));
    const column = Math.min(this.columns - 1, Math.floor(cx));
    const row = Math.min(this.rows - 1, Math.floor(cy));
    const fx = cx - column;
    const fy = cy - row;
    const at = row * (this.columns + 1) + column;
    const below = at + this.columns + 1;
    const top = this.totals[at] * (1 - fx) + this.totals[at + 1] * fx;
    const bottom = this.totals[below] * (1 - fx) + this.totals[below + 1] * fx;
    return top * (1 - fy) + bottom * fy;
  }
}

/** Reads the file format that `scripts/build-map-data.mjs` describes. */
export function decodeGeography(bytes: Uint8Array): Geography {
  let position = 0;
  const unsigned = () => {
    let value = 0;
    let shift = 0;
    let byte: number;
    do {
      byte = bytes[position++];
      value |= (byte & 127) << shift;
      shift += 7;
    } while (byte & 128);
    return value >>> 0;
  };
  const signed = () => {
    const value = unsigned();
    return value & 1 ? -(value + 1) / 2 : value / 2;
  };

  const columns = unsigned();
  const rows = unsigned();
  const cells = new Uint8Array(columns * rows);
  for (let index = 0; index < cells.length; ) {
    const run = unsigned();
    const length = run >>> 2;
    cells.fill(run & 3, index, index + length);
    index += length;
  }

  const roads = Array.from({ length: unsigned() }, (): Road => {
    const major = unsigned() === 0;
    const points = new Float32Array(unsigned() * 2);
    let x = 0;
    let y = 0;
    for (let index = 0; index < points.length; index += 2) {
      points[index] = x += signed() / ROAD_UNITS;
      points[index + 1] = y += signed() / ROAD_UNITS;
    }
    return { major, points };
  });

  return {
    water: new Coverage(columns, rows, cells, WATER),
    parks: new Coverage(columns, rows, cells, PARK),
    roads,
  };
}

export async function loadGeography(signal: AbortSignal): Promise<Geography> {
  const response = await fetch(new URL("./london.bin", import.meta.url), { signal });
  if (!response.ok) throw new Error(`Map data: HTTP ${response.status}`);
  return decodeGeography(new Uint8Array(await response.arrayBuffer()));
}
