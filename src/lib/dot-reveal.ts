const MAX_PIXEL_RATIO = 1.5;
const OPEN_RADIUS = 0.74;

type Options = {
  width: number;
  height: number;
  pitch: number;
  color: string;
  dotColor: string;
  origin: { x: number; y: number };
};

/** Uncovers what is under a canvas by opening its dots, outwards from `origin`. */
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
    context.fillStyle = dotColor;
    context.fill(closed);
    context.globalCompositeOperation = "destination-out";
    context.fill(holes);
  };
}

function disc(path: CanvasPath, x: number, y: number, radius: number): void {
  path.moveTo(x + radius, y);
  path.arc(x, y, radius, 0, Math.PI * 2);
}
