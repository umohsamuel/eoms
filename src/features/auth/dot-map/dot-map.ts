import { SECOND } from "@/constants/time";
import { motionAllowed } from "@/lib/motion";
import { loadGeography, type Geography } from "./geography";
import { DRIFT, Halftone } from "./halftone";

const MAX_PIXEL_RATIO = 2;
const REVEAL_MS = 1.5 * SECOND;
/** From one side to the other. */
const DRIFT_MS = 28 * SECOND;
/** The drift is so slow that more frames would not look any smoother. */
const DRIFT_FRAME_MS = 40;
const LENS_SETTLES_MS = 130;

/** Keeps the map on a canvas moving, and paints only as often as someone could notice. */
export class DotMap {
  private halftone: Halftone | null = null;
  private geography: Geography | null = null;
  private lens = { x: 0, y: 0, strength: 0 };
  private pointing = false;
  private visible = false;
  private arrivedAt = 0;
  private paintedAt = 0;
  private frame = 0;
  private pause: ReturnType<typeof setTimeout> | undefined;

  private readonly still = !motionAllowed();
  private readonly end = new AbortController();
  private readonly resizes = new ResizeObserver(() => this.fit());
  private readonly sight = new IntersectionObserver(([entry]) => {
    this.visible = entry.isIntersecting;
    this.wake();
  });

  constructor(private readonly context: CanvasRenderingContext2D) {
    const { canvas } = context;
    const { signal } = this.end;
    this.resizes.observe(canvas);
    this.sight.observe(canvas);
    if (!this.still) {
      canvas.addEventListener("pointermove", this.point, { signal });
      canvas.addEventListener("pointerleave", this.leave, { signal });
    }
    // Without the data, what stays is an even field of dots.
    loadGeography(signal).then(
      (geography) => {
        this.geography = geography;
        this.arrivedAt = performance.now();
        this.fit();
      },
      () => {},
    );
  }

  destroy(): void {
    this.end.abort();
    this.resizes.disconnect();
    this.sight.disconnect();
    clearTimeout(this.pause);
    cancelAnimationFrame(this.frame);
  }

  private fit(): void {
    const { canvas } = this.context;
    const { clientWidth: width, clientHeight: height } = canvas;
    if (width === 0 || height === 0) return;
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    this.halftone = new Halftone(this.geography, width, height, ratio);
    this.paint(performance.now());
  }

  private point = ({ pointerType, offsetX, offsetY }: PointerEvent): void => {
    if (pointerType !== "mouse") return;
    this.pointing = true;
    Object.assign(this.lens, { x: offsetX, y: offsetY });
    this.wake();
  };

  private leave = (): void => {
    this.pointing = false;
    this.wake();
  };

  private wake = (): void => {
    clearTimeout(this.pause);
    if (this.visible && !this.frame) this.frame = requestAnimationFrame(this.paint);
  };

  private paint = (time: number): void => {
    clearTimeout(this.pause);
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    const elapsed = Math.max(0, time - this.arrivedAt);
    const reveal = this.still ? 1 : Math.min(1, elapsed / REVEAL_MS);
    const swelling = this.settleLens(time - this.paintedAt);
    this.paintedAt = time;
    this.halftone?.draw(this.context, {
      reveal: easeInOut(reveal),
      drift: this.still ? 0 : DRIFT * Math.cos((Math.PI * elapsed) / DRIFT_MS),
      lens: this.lens,
    });
    if (this.still || !this.geography) return;
    if (reveal < 1 || swelling) this.wake();
    else this.pause = setTimeout(this.wake, DRIFT_FRAME_MS);
  };

  /** Moves the lens towards full strength, or back. Returns whether it is still on its way. */
  private settleLens(milliseconds: number): boolean {
    const distance = Number(this.pointing) - this.lens.strength;
    if (Math.abs(distance) < 0.005) return false;
    this.lens.strength += distance * (1 - Math.exp(-Math.min(50, milliseconds) / LENS_SETTLES_MS));
    return true;
  }
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
