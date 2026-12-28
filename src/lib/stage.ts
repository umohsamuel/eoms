const MAX_PIXEL_RATIO = 2;

export type Paint = (context: CanvasRenderingContext2D, stage: Stage, time: number) => boolean;

/**
 * A canvas that draws only when something changed. `paint` returns true while it
 * needs another frame; otherwise the stage sleeps until `invalidate` is called.
 * It follows its element's size and stops while it is off screen.
 */
export class Stage {
  width = 0;
  height = 0;
  private frame = 0;
  private visible = true;
  private resize: ResizeObserver;
  private intersection: IntersectionObserver;

  constructor(
    readonly canvas: HTMLCanvasElement,
    private readonly paint: Paint,
    onResize?: (width: number, height: number) => void,
  ) {
    this.resize = new ResizeObserver(([{ contentRect }]) => {
      this.width = contentRect.width;
      this.height = contentRect.height;
      onResize?.(this.width, this.height);
      this.invalidate();
    });
    this.resize.observe(canvas);
    this.intersection = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.invalidate();
    });
    this.intersection.observe(canvas);
  }

  invalidate = (): void => {
    if (this.frame || !this.visible || this.width === 0) return;
    this.frame = requestAnimationFrame(this.run);
  };

  destroy(): void {
    cancelAnimationFrame(this.frame);
    this.resize.disconnect();
    this.intersection.disconnect();
  }

  private run = (time: number): void => {
    this.frame = 0;
    const context = this.canvas.getContext("2d");
    if (!context) return;
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    const width = Math.round(this.width * ratio);
    const height = Math.round(this.height * ratio);
    if (this.canvas.width !== width) this.canvas.width = width;
    if (this.canvas.height !== height) this.canvas.height = height;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (this.paint(context, this, time)) this.invalidate();
  };
}

/** Canvas cannot use CSS variables, so ask the browser what they resolve to here. */
export function readColors<Name extends string>(
  element: HTMLElement,
  names: readonly Name[],
): Record<Name, string> {
  const previous = element.style.color;
  const colors = Object.fromEntries(
    names.map((name) => {
      element.style.color = `var(--${name})`;
      return [name, getComputedStyle(element).color];
    }),
  ) as Record<Name, string>;
  element.style.color = previous;
  return colors;
}

/** Adds a disc to a path, so that one fill can draw a whole batch. */
export function disc(path: CanvasPath, x: number, y: number, radius: number): void {
  path.moveTo(x + radius, y);
  path.arc(x, y, radius, 0, Math.PI * 2);
}
