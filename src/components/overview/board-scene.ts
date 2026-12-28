import { drawStatus, STATUS_COLORS, type StatusColors } from "@/components/dots/draw-status";
import type { BoardLayout } from "@/lib/board-layout";
import type { RequestStatus } from "@/lib/contracts";
import { motionAllowed } from "@/lib/motion";
import { disc, readColors, Stage } from "@/lib/stage";

export type Placement = { id: string; status: RequestStatus; x: number; y: number };

type Disc = {
  status: RequestStatus | null;
  previous: RequestStatus | null;
  flippedAt: number;
  x: number;
  y: number;
  target: { x: number; y: number };
  /** Discs of one move set off one after the other. */
  leavesAt: number;
};
/** Why the board is changing: it decides how the discs set off. */
type Mode = "first" | "regroup" | "rewind" | "live";
type Ripple = { x: number; y: number; startedAt: number };

const RADIUS = 0.39;
const FLIP_MS = 380;
const RIPPLE_MS = 1_100;
const RIPPLE_CELLS = 11;
/** Share of the remaining distance a disc covers per millisecond. */
const PULL = 0.0085;
const LENS_CELLS = 1.7;

/**
 * Draws the board. React decides where every disc belongs; the scene only knows
 * how to get there, so a new target can arrive at any time, even mid-flight.
 */
export class BoardScene {
  private stage: Stage;
  private layout: BoardLayout | null = null;
  private discs = new Map<string, Disc>();
  private ripples: Ripple[] = [];
  private pointer: { x: number; y: number } | null = null;
  private lens = { x: 0, y: 0, strength: 0 };
  private colors: StatusColors & { unlit: string };
  private lastFrame = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.colors = readColors(canvas, [...STATUS_COLORS, "unlit"]);
    this.stage = new Stage(canvas, this.paint);
  }

  destroy(): void {
    this.stage.destroy();
  }

  arrange(layout: BoardLayout, placements: Placement[], mode: Mode): void {
    const now = performance.now();
    const animate = motionAllowed();
    this.layout = layout;
    const placed = new Set<string>();

    placements.forEach(({ id, status, x, y }, index) => {
      placed.add(id);
      let current = this.discs.get(id);
      if (!current) {
        current = { status: null, previous: null, flippedAt: 0, x, y, target: { x, y }, leavesAt: 0 };
        this.discs.set(id, current);
      }
      if (current.status === null) Object.assign(current, { x, y });
      if (current.status !== status) {
        current.previous = current.status;
        current.status = status;
        current.flippedAt = animate ? now + (mode === "first" ? (x / layout.pitch) * 22 : 0) : -FLIP_MS;
        if (mode === "live" && animate) this.ripples.push({ x, y, startedAt: now });
      }
      if (current.target.x !== x || current.target.y !== y) {
        current.target = { x, y };
        current.leavesAt = mode === "regroup" ? now + index * Math.min(9, 420 / placements.length) : now;
        if (!animate) Object.assign(current, { x, y });
      }
    });

    for (const [id, item] of this.discs) {
      if (placed.has(id) || item.status === null) continue;
      Object.assign(item, { previous: item.status, status: null, flippedAt: animate ? now : -FLIP_MS });
    }
    this.stage.invalidate();
  }

  point(pointer: { x: number; y: number } | null): void {
    this.pointer = pointer;
    this.stage.invalidate();
  }

  private paint = (
    context: CanvasRenderingContext2D,
    { width, height }: Stage,
    time: number,
  ): boolean => {
    const { layout, colors } = this;
    if (!layout) return false;
    const elapsed = Math.min(48, time - this.lastFrame);
    this.lastFrame = time;
    let busy = this.moveLens(elapsed);
    this.ripples = this.ripples.filter(({ startedAt }) => time - startedAt < RIPPLE_MS);
    busy ||= this.ripples.length > 0;

    context.clearRect(0, 0, width, height);
    const base = layout.pitch * RADIUS;

    const unlit = new Path2D();
    for (let row = 0; row < layout.rows; row += 1) {
      for (let column = 0; column < layout.columns; column += 1) {
        const x = (column + 0.5) * layout.pitch;
        const y = layout.offsetY + (row + 0.5) * layout.pitch;
        disc(unlit, x, y, base * 0.94 * this.swell(x, y, time));
      }
    }
    context.fillStyle = colors.unlit;
    context.fill(unlit);

    for (const item of this.discs.values()) {
      const dx = item.target.x - item.x;
      const dy = item.target.y - item.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 0.3) {
        busy = true;
        if (time >= item.leavesAt) {
          const step = 1 - Math.exp(-PULL * elapsed);
          item.x += dx * step;
          item.y += dy * step;
        }
      } else if (distance > 0) {
        Object.assign(item, item.target);
      }

      const progress = (time - item.flippedAt) / FLIP_MS;
      if (progress < 1) busy = true;
      const turned = Math.min(1, Math.max(0, progress));
      const face = turned < 0.5 ? item.previous : item.status;
      if (!face) continue;
      const lift = 1 + Math.min(0.3, distance / (layout.pitch * 14));
      const radius = base * lift * this.swell(item.x, item.y, time);
      drawStatus(context, face, item.x, item.y, radius, colors, Math.abs(Math.cos(turned * Math.PI)));
    }
    return busy;
  };

  /** Discs grow under the pointer and as the ring from a live change passes by. */
  private swell(x: number, y: number, time: number): number {
    const pitch = this.layout!.pitch;
    let size = 1;
    if (this.lens.strength > 0.01) {
      const cells = Math.hypot(x - this.lens.x, y - this.lens.y) / pitch / LENS_CELLS;
      size += 0.3 * this.lens.strength * Math.exp(-cells * cells);
    }
    for (const ripple of this.ripples) {
      const progress = (time - ripple.startedAt) / RIPPLE_MS;
      const cells = Math.hypot(x - ripple.x, y - ripple.y) / pitch - progress * RIPPLE_CELLS;
      size += 0.26 * (1 - progress) * Math.exp(-cells * cells);
    }
    return size;
  }

  private moveLens(elapsed: number): boolean {
    const { lens, pointer } = this;
    if (pointer && lens.strength < 0.01) Object.assign(lens, pointer);
    const goal = pointer && motionAllowed() ? 1 : 0;
    const step = 1 - Math.exp(-0.014 * elapsed);
    lens.strength += (goal - lens.strength) * step;
    if (pointer) {
      lens.x += (pointer.x - lens.x) * step * 1.6;
      lens.y += (pointer.y - lens.y) * step * 1.6;
    }
    const settled = pointer
      ? Math.hypot(pointer.x - lens.x, pointer.y - lens.y) < 0.4 && Math.abs(goal - lens.strength) < 0.01
      : lens.strength < 0.01;
    if (settled && !pointer) lens.strength = 0;
    return !settled;
  }
}
