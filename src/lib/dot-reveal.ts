import { disc } from "./stage";

const MAX_PIXEL_RATIO = 1.5;
/** Past this share of the spacing, neighbouring holes overlap and nothing is left between them. */
const OPEN_RADIUS = 0.74;

type Options = {
  width: number;
  height: number;
  pitch: number;
  /** The colour of the cover that opens up. */
  color: string;
  /** Unlit dots drawn on the cover where it is still closed. */
  dotColor?: string;
  /** Where the opening starts, as shares of the width and height. */
  origin: { x: number; y: number };
};

/**
 * Covers a canvas with a colour and returns a painter that opens it dot by dot
 * onto whatever lies behind. Null when the browser has no 2D canvas.
 */
export function dotReveal(
  canvas: HTMLCanvasElement,
  { width, height, pitch, color, dotColor, origin }: Options,
): ((progress: number) => void) | null {
  const context = canvas.getContext("2d");
  if (!context) return null;
  const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  context.scale(ratio, ratio);

  const start = { x: origin.x * width, y: origin.y * height };
  const reach = Math.hypot(
    Math.max(start.x, width - start.x),
    Math.max(start.y, height - start.y),
  );
  const dots: { x: number; y: number; distance: number }[] = [];
  // Counted out from the middle, like a centred CSS background with the same spacing.
  for (let y = (height / 2) % pitch; y < height + pitch; y += pitch) {
    for (let x = (width / 2) % pitch; x < width + pitch; x += pitch) {
      dots.push({ x, y, distance: Math.hypot(x - start.x, y - start.y) / reach });
    }
  }

  return (progress) => {
    context.globalCompositeOperation = "source-over";
    context.clearRect(0, 0, width, height);
    if (progress >= 1) return;
    context.fillStyle = color;
    context.fillRect(0, 0, width, height);
    const closed = new Path2D();
    const holes = new Path2D();
    for (const { x, y, distance } of dots) {
      const open = Math.min(1, Math.max(0, progress * 1.6 - distance * 0.6));
      if (open < 1) disc(closed, x, y, pitch * 0.38);
      if (open > 0) disc(holes, x, y, pitch * OPEN_RADIUS * open);
    }
    if (dotColor) {
      context.fillStyle = dotColor;
      context.fill(closed);
    }
    context.globalCompositeOperation = "destination-out";
    context.fill(holes);
  };
}
