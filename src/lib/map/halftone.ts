import { disc } from "@/lib/stage";
import type { Geography } from "./geography";

/** What the map shows: the grid point in the middle, and pixels per grid cell. */
export type MapView = { x: number; y: number; scale: number };
export type MapColors = { land: string; water: string; park: string; road: string };

const LAND_RADIUS = 0.13;
const PARK_RADIUS = 0.27;
const WATER_RADIUS = 0.47;
/** Below this, a pond or canal is a speck that says nothing. */
const MIN_WATER = 0.26;
const MIN_PARK = 0.45;
/** Zoomed in, sampling a little wider than one cell rounds off the grid's corners. */
const MIN_SAMPLE_CELLS = 1.5;
const ROADS_FROM_SCALE = 4.5;
const LENS_RADIUS = 110;

type Frame = {
  width: number;
  height: number;
  /** Where the middle of the view sits on the canvas. */
  focus: { x: number; y: number };
  view: MapView;
  /** 0 is an unlit board and 1 the finished map. Between them the river fills from the west. */
  reveal: number;
  /** Dots near this point swell. */
  lens: { x: number; y: number; strength: number };
};

/**
 * Draws London on a fixed screen of dots. The dots never move: the map slides
 * underneath and each dot grows with the water or park it covers.
 */
export class Halftone {
  private landKey = "";
  private land: CanvasPattern | null = null;

  constructor(private readonly targetPitch: number) {}

  draw(
    context: CanvasRenderingContext2D,
    { width, height, focus, view, reveal, lens }: Frame,
    geography: Geography | null,
    colors: MapColors,
  ): void {
    const ratio = context.getTransform().a;
    // A whole number of device pixels keeps every dot equally sharp.
    const pitch = Math.max(1, Math.round(this.targetPitch * ratio)) / ratio;
    this.drawLand(context, pitch * ratio, colors.land);
    const swell = (x: number, y: number) => {
      if (lens.strength < 0.01) return 0;
      const distance = Math.hypot(x - lens.x, y - lens.y) / LENS_RADIUS;
      return distance < 1 ? lens.strength * (1 - distance * distance) ** 2 : 0;
    };
    if (!geography) return;

    if (view.scale >= ROADS_FROM_SCALE) {
      this.drawRoads(context, { width, height, focus, view }, geography, colors);
    }

    const sample = Math.max(pitch / view.scale, MIN_SAMPLE_CELLS);
    const water = new Path2D();
    const parks = new Path2D();
    const land = new Path2D();
    for (let y = pitch / 2; y < height + pitch; y += pitch) {
      const gridY = view.y + (y - focus.y) / view.scale;
      for (let x = pitch / 2; x < width + pitch; x += pitch) {
        const growth = Math.min(1, Math.max(0, reveal * 1.7 - (x / width) * 0.7));
        if (growth === 0) break;
        const grown = swell(x, y);
        const gridX = view.x + (x - focus.x) / view.scale;
        const wet = geography.water.around(gridX, gridY, sample);
        if (wet > MIN_WATER) {
          const size = Math.sqrt(Math.min(1, wet * 1.3));
          disc(water, x, y, pitch * growth * WATER_RADIUS * Math.min(1.06, size + grown * 0.5));
        } else if (geography.parks.around(gridX, gridY, sample) > MIN_PARK) {
          disc(parks, x, y, pitch * growth * PARK_RADIUS * (1 + grown * 0.6));
        } else if (grown > 0.02) {
          disc(land, x, y, pitch * LAND_RADIUS * (1 + grown * 1.9));
        }
      }
    }
    context.fillStyle = colors.land;
    context.fill(land);
    context.fillStyle = colors.park;
    context.fill(parks);
    context.fillStyle = colors.water;
    context.fill(water);
  }

  /** One dot, repeated by the browser. */
  private drawLand(context: CanvasRenderingContext2D, size: number, color: string): void {
    const key = `${size} ${color}`;
    if (key !== this.landKey) {
      const tile = document.createElement("canvas");
      tile.width = tile.height = size;
      const dot = tile.getContext("2d");
      if (!dot) return;
      dot.fillStyle = color;
      dot.beginPath();
      disc(dot, size / 2, size / 2, size * LAND_RADIUS);
      dot.fill();
      this.land = context.createPattern(tile, "repeat");
      this.landKey = key;
    }
    context.save();
    context.resetTransform();
    context.clearRect(0, 0, context.canvas.width, context.canvas.height);
    if (this.land) context.fillStyle = this.land;
    context.fillRect(0, 0, context.canvas.width, context.canvas.height);
    context.restore();
  }

  private drawRoads(
    context: CanvasRenderingContext2D,
    { width, height, focus, view }: Omit<Frame, "reveal" | "lens">,
    geography: Geography,
    colors: MapColors,
  ): void {
    const left = view.x - focus.x / view.scale;
    const top = view.y - focus.y / view.scale;
    const right = left + width / view.scale;
    const bottom = top + height / view.scale;
    context.strokeStyle = colors.road;
    context.lineJoin = "round";
    for (const major of [false, true]) {
      context.beginPath();
      for (const { points, bounds, major: isMajor } of geography.roads) {
        if (isMajor !== major) continue;
        if (bounds.right < left || bounds.left > right) continue;
        if (bounds.bottom < top || bounds.top > bottom) continue;
        for (let index = 0; index < points.length; index += 2) {
          const x = (points[index] - left) * view.scale;
          const y = (points[index + 1] - top) * view.scale;
          if (index === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
      }
      context.lineWidth = major ? 1.75 : 1;
      context.stroke();
    }
  }
}
