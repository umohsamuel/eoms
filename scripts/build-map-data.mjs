/**
 * Builds src/lib/map/london.bin, the geography behind the dot map.
 *
 *   node scripts/build-map-data.mjs
 *
 * It reads OpenStreetMap water, parks and main roads from the free OpenFreeMap
 * vector tiles, samples water and parks onto a square grid, and simplifies the
 * roads. The app ships the result, so it never contacts a map service itself.
 *
 * File layout, all integers unsigned LEB128:
 *   columns, rows
 *   runs of (length << 2 | value) in row order, value 0 land, 1 water, 2 park
 *   road count, then per road: class (0 major, 1 minor), point count,
 *   and zigzag deltas of x and y in eighths of a grid cell
 */
import { writeFileSync } from "node:fs";
import { VectorTile } from "@mapbox/vector-tile";
import { PbfReader } from "pbf";

const WEST = -0.38;
const EAST = 0.14;
const NORTH = 51.625;
const COLUMNS = 528;
const ZOOM = 12;
const ROAD_UNITS = 8;

const mercatorX = (lng) => (lng + 180) / 360;
const mercatorY = (lat) => {
  const sin = Math.sin((lat * Math.PI) / 180);
  return 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
};

const originX = mercatorX(WEST);
const originY = mercatorY(NORTH);
const cell = (mercatorX(EAST) - originX) / COLUMNS;
const ROWS = Math.ceil((mercatorY(51.385) - originY) / cell);
const toGrid = ([x, y]) => [(x - originX) / cell, (y - originY) / cell];

const { tiles: [template] } = await (await fetch("https://tiles.openfreemap.org/planet")).json();
const scale = 2 ** ZOOM;
const jobs = [];
for (let x = Math.floor(originX * scale); x <= (originX + COLUMNS * cell) * scale; x += 1) {
  for (let y = Math.floor(originY * scale); y <= (originY + ROWS * cell) * scale; y += 1) {
    jobs.push([x, y]);
  }
}

const water = [];
const parks = [];
const roads = [];
const places = [];

async function readTile([tx, ty]) {
  const url = template.replace("{z}", ZOOM).replace("{x}", tx).replace("{y}", ty);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  const tile = new VectorTile(new PbfReader(new Uint8Array(await response.arrayBuffer())));
  const each = (name, visit) => {
    const layer = tile.layers[name];
    for (let i = 0; i < (layer?.length ?? 0); i += 1) {
      const feature = layer.feature(i);
      const rings = feature
        .loadGeometry()
        .map((ring) =>
          ring.map(({ x, y }) =>
            toGrid([(tx + x / layer.extent) / scale, (ty + y / layer.extent) / scale]),
          ),
        );
      visit(feature.properties, rings);
    }
  };
  each("water", (properties, rings) => {
    if (properties.brunnel !== "tunnel") water.push(rings);
  });
  each("park", (_, rings) => rings[0]?.length > 2 && parks.push(rings));
  each("landcover", ({ class: kind }, rings) => {
    if (kind === "grass" || kind === "wood") parks.push(rings);
  });
  each("transportation", ({ class: kind, ramp, brunnel }, rings) => {
    if (ramp || brunnel === "tunnel") return;
    const major = kind === "motorway" || kind === "trunk" || kind === "primary";
    if (major || kind === "secondary") rings.forEach((line) => roads.push([major ? 0 : 1, line]));
  });
  each("place", ({ class: kind, name, rank }, [[point]]) => {
    places.push({ kind, name, rank, point });
  });
}

for (let i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map(readTile));

/** Even-odd scanline fill, sampling the centre of each grid cell. */
function fill(grid, polygons, value) {
  for (const rings of polygons) {
    const ys = rings.flat().map(([, y]) => y);
    const top = Math.max(0, Math.floor(ys.reduce((a, b) => Math.min(a, b), Infinity)));
    const bottom = Math.min(ROWS - 1, Math.ceil(ys.reduce((a, b) => Math.max(a, b), -Infinity)));
    for (let row = top; row <= bottom; row += 1) {
      const centre = row + 0.5;
      const crossings = [];
      for (const ring of rings) {
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
          const [ax, ay] = ring[j];
          const [bx, by] = ring[i];
          if (ay > centre !== by > centre) crossings.push(ax + ((centre - ay) / (by - ay)) * (bx - ax));
        }
      }
      crossings.sort((a, b) => a - b);
      for (let i = 0; i + 1 < crossings.length; i += 2) {
        const from = Math.max(0, Math.ceil(crossings[i] - 0.5));
        const to = Math.min(COLUMNS - 1, Math.floor(crossings[i + 1] - 0.5));
        for (let column = from; column <= to; column += 1) grid[row * COLUMNS + column] = value;
      }
    }
  }
}

const grid = new Uint8Array(COLUMNS * ROWS);
fill(grid, parks, 2);
fill(grid, water, 1);

/** Douglas-Peucker simplification. */
function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const [ax, ay] = points[0];
  const [bx, by] = points.at(-1);
  const length = Math.hypot(bx - ax, by - ay) || 1e-9;
  let furthest = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i += 1) {
    const [x, y] = points[i];
    const distance = Math.abs((by - ay) * x - (bx - ax) * y + bx * ay - by * ax) / length;
    if (distance > furthest) [furthest, index] = [distance, i];
  }
  if (furthest <= tolerance) return [points[0], points.at(-1)];
  return [
    ...simplify(points.slice(0, index + 1), tolerance).slice(0, -1),
    ...simplify(points.slice(index), tolerance),
  ];
}

/** Joins lines that share an end point, which removes most tile and tag boundaries. */
function join(lines) {
  const key = ([x, y]) => `${Math.round(x * 16)},${Math.round(y * 16)}`;
  const byStart = new Map();
  for (const line of lines) byStart.set(key(line[0]), [...(byStart.get(key(line[0])) ?? []), line]);
  const used = new Set();
  const joined = [];
  for (const line of lines) {
    if (used.has(line)) continue;
    used.add(line);
    let current = line;
    for (;;) {
      const next = byStart.get(key(current.at(-1)))?.find((candidate) => !used.has(candidate));
      if (!next) break;
      used.add(next);
      current = [...current, ...next.slice(1)];
    }
    joined.push(current);
  }
  return joined;
}

const inside = ([x, y]) => x >= 0 && y >= 0 && x <= COLUMNS && y <= ROWS;
const outputRoads = [0, 1].flatMap((kind) =>
  join(roads.filter(([k, line]) => k === kind && line.length > 1 && line.some(inside)).map(([, line]) => line))
    .map((line) => simplify(line, kind === 0 ? 0.16 : 0.22))
    .filter((line) => {
      const length = line.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - line[i][0], y - line[i][1]), 0);
      return length > (kind === 0 ? 1.5 : 4);
    })
    .map((line) => [kind, line]),
);

const bytes = [];
const unsigned = (value) => {
  let rest = value >>> 0;
  while (rest > 127) {
    bytes.push((rest & 127) | 128);
    rest >>>= 7;
  }
  bytes.push(rest);
};
const signed = (value) => unsigned(value < 0 ? -value * 2 - 1 : value * 2);

unsigned(COLUMNS);
unsigned(ROWS);
for (let i = 0; i < grid.length; ) {
  let end = i + 1;
  while (end < grid.length && grid[end] === grid[i]) end += 1;
  unsigned(((end - i) << 2) | grid[i]);
  i = end;
}
const maskBytes = bytes.length;
unsigned(outputRoads.length);
for (const [kind, line] of outputRoads) {
  unsigned(kind);
  unsigned(line.length);
  let [px, py] = [0, 0];
  for (const [x, y] of line) {
    const [qx, qy] = [Math.round(x * ROAD_UNITS), Math.round(y * ROAD_UNITS)];
    signed(qx - px);
    signed(qy - py);
    [px, py] = [qx, qy];
  }
}
writeFileSync(new URL("../src/lib/map/london.bin", import.meta.url), Uint8Array.from(bytes));

console.log({
  tiles: jobs.length, COLUMNS, ROWS, cell, originX, originY,
  water: grid.filter((v) => v === 1).length / grid.length,
  park: grid.filter((v) => v === 2).length / grid.length,
  roads: outputRoads.length, points: outputRoads.reduce((n, [, l]) => n + l.length, 0),
  maskBytes, totalBytes: bytes.length,
});
const labels = new Map();
for (const { kind, name, rank, point } of places) {
  if (point && inside(point)) labels.set(name, { kind, rank, x: +point[0].toFixed(1), y: +point[1].toFixed(1) });
}
console.log([...labels].filter(([, l]) => l.kind !== "hamlet" && l.kind !== "isolated_dwelling").map(([n, l]) => `${n}|${l.kind}|${l.rank}|${l.x}|${l.y}`).join("\n"));
