import { toGrid, type Geography, type GridPoint } from "./geography";

const COLORS = { land: "#356552", park: "#437c63", water: "#a78ce5", road: "#2a5746" };

const PITCH = 13;
const MARGIN = 28;
/** How far a dot reaches, as a share of the pitch. */
const LAND_RADIUS = 0.13;
const PARK_RADIUS = 0.27;
const WATER_RADIUS = 0.47;
/** How much of the ground under a dot has to be water, or park, for the dot to show it. */
const MIN_WATER = 0.26;
const MIN_PARK = 0.45;
const MIN_SAMPLE_CELLS = 1.5;
/** Pixels per grid cell. Any smaller, and the river falls apart into single dots. */
const MIN_SCALE = 2.6;
/** On a smaller map the roads would crowd the dots. */
const ROADS_FROM_SCALE = 4.5;
const LENS_RADIUS = 110;

/** From Hyde Park to Greenwich. */
const [NORTH_WEST, SOUTH_EAST] = [
  { lat: 51.532, lng: -0.165 },
  { lat: 51.472, lng: -0.005 },
].map(toGrid);

/** How far the map moves to either side, in pixels. */
export const DRIFT = 110;

export type Moment = {
  /** From 0, before the dots appear, to 1. */
  reveal: number;
  /** How far the map is from its centre, up to `DRIFT`. */
  drift: number;
  lens: { x: number; y: number; strength: number };
};

/**
 * Paints the map as dots of different sizes, like a flip-dot sign: the dots stay where
 * they are while the map moves behind them. One instance is good for one canvas size.
 */
export class Halftone {
  private readonly pitch: number;
  private readonly scale: number;
  private readonly centre: GridPoint;
  private readonly land: HTMLCanvasElement;
  private readonly roads: HTMLCanvasElement | null;

  constructor(
    private readonly geography: Geography | null,
    private readonly width: number,
    private readonly height: number,
    private readonly ratio: number,
  ) {
    // Whole device pixels, so that every dot looks the same.
    this.pitch = Math.max(1, Math.round(PITCH * ratio)) / ratio;
    this.scale = Math.max(
      MIN_SCALE,
      Math.min(
        (width - 2 * MARGIN) / (SOUTH_EAST.x - NORTH_WEST.x),
        (height - 2 * MARGIN) / (SOUTH_EAST.y - NORTH_WEST.y),
      ),
    );
    this.centre = {
      x: (NORTH_WEST.x + SOUTH_EAST.x) / 2,
      y: (NORTH_WEST.y + SOUTH_EAST.y) / 2,
    };
    this.land = this.drawLandDot();
    this.roads = geography && this.scale >= ROADS_FROM_SCALE ? this.drawRoads(geography.roads) : null;
  }

  draw(context: CanvasRenderingContext2D, moment: Moment): void {
    const { canvas } = context;
    context.resetTransform();
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = context.createPattern(this.land, "repeat") ?? COLORS.land;
    context.fillRect(0, 0, canvas.width, canvas.height);
    if (this.roads) context.drawImage(this.roads, (moment.drift - DRIFT) * this.ratio, 0);
    context.scale(this.ratio, this.ratio);
    if (this.geography) this.drawDots(context, this.geography, moment);
  }

  private drawDots(
    context: CanvasRenderingContext2D,
    { water, parks }: Geography,
    { reveal, drift, lens }: Moment,
  ): void {
    const { width, height, pitch, scale, centre } = this;
    const sample = Math.max(pitch / scale, MIN_SAMPLE_CELLS);
    const paths = { land: new Path2D(), park: new Path2D(), water: new Path2D() };
    for (let y = pitch / 2; y < height + pitch; y += pitch) {
      const gridY = centre.y + (y - height / 2) / scale;
      for (let x = pitch / 2; x < width + pitch; x += pitch) {
        const grown = Math.min(1, reveal * 1.7 - (x / width) * 0.7);
        if (grown <= 0) break;
        const swell = swellAt(x, y, lens);
        const gridX = centre.x + (x - width / 2 - drift) / scale;
        const wet = water.around(gridX, gridY, sample);
        if (wet > MIN_WATER) {
          const size = Math.sqrt(Math.min(1, wet * 1.3));
          disc(paths.water, x, y, pitch * grown * WATER_RADIUS * Math.min(1.06, size + swell * 0.5));
        } else if (parks.around(gridX, gridY, sample) > MIN_PARK) {
          disc(paths.park, x, y, pitch * grown * PARK_RADIUS * (1 + swell * 0.6));
        } else if (swell > 0.02) {
          disc(paths.land, x, y, pitch * LAND_RADIUS * (1 + swell * 1.9));
        }
      }
    }
    for (const kind of ["land", "park", "water"] as const) {
      context.fillStyle = COLORS[kind];
      context.fill(paths[kind]);
    }
  }

  /** The dot that repeats over the whole canvas. */
  private drawLandDot(): HTMLCanvasElement {
    const size = Math.round(this.pitch * this.ratio);
    return paintedCanvas(size, size, (context) => {
      const path = new Path2D();
      disc(path, size / 2, size / 2, size * LAND_RADIUS);
      context.fillStyle = COLORS.land;
      context.fill(path);
    });
  }

  /** Drawn once and then only moved, so it is wider than the canvas by the drift on both sides. */
  private drawRoads(roads: Geography["roads"]): HTMLCanvasElement {
    const { width, height, ratio, scale, centre } = this;
    const full = width + 2 * DRIFT;
    return paintedCanvas(full * ratio, height * ratio, (context) => {
      context.scale(ratio, ratio);
      context.strokeStyle = COLORS.road;
      context.lineJoin = "round";
      for (const major of [false, true]) {
        context.beginPath();
        for (const { points, major: isMajor } of roads) {
          if (isMajor !== major) continue;
          for (let index = 0; index < points.length; index += 2) {
            const x = (points[index] - centre.x) * scale + full / 2;
            const y = (points[index + 1] - centre.y) * scale + height / 2;
            if (index === 0) context.moveTo(x, y);
            else context.lineTo(x, y);
          }
        }
        context.lineWidth = major ? 1.75 : 1;
        context.stroke();
      }
    });
  }
}

/** How much a dot grows because the pointer is near it, from 0 to 1. */
function swellAt(x: number, y: number, lens: Moment["lens"]): number {
  if (lens.strength < 0.01) return 0;
  const distance = Math.hypot(x - lens.x, y - lens.y) / LENS_RADIUS;
  return distance < 1 ? lens.strength * (1 - distance * distance) ** 2 : 0;
}

function disc(path: Path2D, x: number, y: number, radius: number): void {
  path.moveTo(x + radius, y);
  path.arc(x, y, radius, 0, Math.PI * 2);
}

function paintedCanvas(
  width: number,
  height: number,
  paint: (context: CanvasRenderingContext2D) => void,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width);
  canvas.height = Math.ceil(height);
  const context = canvas.getContext("2d");
  if (context) paint(context);
  return canvas;
}
