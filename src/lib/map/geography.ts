import type { Coordinates } from "@/lib/contracts";

/*
 * Written by scripts/build-map-data.mjs: a Web Mercator grid over London whose
 * cells are about 68 m wide. Positions on it are plain numbers, so everything
 * after this file is ordinary 2D geometry.
 */
const ORIGIN_X = 0.49894444444444447;
const ORIGIN_Y = 0.33200000515036654;
const CELL = 0.0000027356902356901796;
const ROAD_UNITS = 8;

const WATER = 1;
const PARK = 2;

export type GridPoint = { x: number; y: number };
export type Road = { major: boolean; points: Float32Array; bounds: Bounds };
export type Bounds = { left: number; top: number; right: number; bottom: number };

export function toGrid({ lat, lng }: Coordinates): GridPoint {
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360 - ORIGIN_X) / CELL,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI) - ORIGIN_Y) / CELL,
  };
}

/**
 * Running totals of a yes/no grid. The share of any rectangle that is covered
 * then takes four lookups, whatever its size, which is what lets the map redraw
 * at every zoom level without precomputed tiles.
 */
class Coverage {
  private readonly totals: Uint32Array;

  constructor(
    private readonly columns: number,
    private readonly rows: number,
    isCovered: (index: number) => boolean,
  ) {
    const stride = columns + 1;
    this.totals = new Uint32Array(stride * (rows + 1));
    for (let row = 0; row < rows; row += 1) {
      let sum = 0;
      for (let column = 0; column < columns; column += 1) {
        if (isCovered(row * columns + column)) sum += 1;
        this.totals[(row + 1) * stride + column + 1] = this.totals[row * stride + column + 1] + sum;
      }
    }
  }

  /** Share of a square around a point that is covered, from 0 to 1. */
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

export type Geography = {
  columns: number;
  rows: number;
  water: Coverage;
  parks: Coverage;
  roads: Road[];
};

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
    const bounds = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
    let x = 0;
    let y = 0;
    for (let index = 0; index < points.length; index += 2) {
      x += signed() / ROAD_UNITS;
      y += signed() / ROAD_UNITS;
      points[index] = x;
      points[index + 1] = y;
      bounds.left = Math.min(bounds.left, x);
      bounds.right = Math.max(bounds.right, x);
      bounds.top = Math.min(bounds.top, y);
      bounds.bottom = Math.max(bounds.bottom, y);
    }
    return { major, points, bounds };
  });

  return {
    columns,
    rows,
    water: new Coverage(columns, rows, (index) => cells[index] === WATER),
    parks: new Coverage(columns, rows, (index) => cells[index] === PARK),
    roads,
  };
}

let loading: Promise<Geography> | undefined;

/** Downloads the map once per page load, however many maps are on screen. */
export function loadGeography(): Promise<Geography> {
  loading ??= fetch(new URL("./london.bin", import.meta.url))
    .then((response) => {
      if (!response.ok) throw new Error(`Map data: HTTP ${response.status}`);
      return response.arrayBuffer();
    })
    .then((buffer) => decodeGeography(new Uint8Array(buffer)))
    .catch((error: unknown) => {
      loading = undefined;
      throw error;
    });
  return loading;
}
