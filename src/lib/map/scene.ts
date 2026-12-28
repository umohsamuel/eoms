import type { Coordinates } from "@/lib/contracts";
import { gsap, motionAllowed } from "@/lib/motion";
import { disc, readColors, Stage } from "@/lib/stage";
import { onThemeChange } from "@/lib/theme";
import { toGrid, type Geography, type GridPoint } from "./geography";
import { Halftone, type MapView } from "./halftone";
import { LABELS } from "./labels";

export type Insets = { top: number; right: number; bottom: number; left: number };
export type MapOptions = {
  pitch: number;
  /** Space to keep clear of the subject, for example under a floating panel. */
  insets: (width: number) => Insets;
  minScale: number;
  maxScale: number;
  labels: boolean;
};

type Marker = {
  /** The trip it is on, or its place when `from` and `to` are the same. */
  from: GridPoint;
  to: GridPoint;
  startedAt: number;
  milliseconds: number;
  trail: GridPoint[];
  glide: Animation | null;
};

const COLORS = ["map-land", "map-water", "map-park", "map-road", "map-label", "map-ground", "map-route"] as const;
const PLACES = LABELS.map((label) => ({ ...label, ...toGrid(label) }));
const TRAIL_LENGTH = 26;
const MINOR_LABELS_FROM_SCALE = 5;
/** A location far from the last one is a jump after a gap, not movement to animate. */
const JUMP_CELLS = 12;
/** How long the camera has to hold still before markers glide by themselves again. */
const CAMERA_REST_MS = 120;

/**
 * The map without React: a camera, a dot-matrix base, an overlay for routes and
 * trails, and markers that are ordinary HTML elements moved with transforms.
 *
 * While the camera rests, the browser's compositor glides the markers, which costs no
 * script at all. While it moves, every frame places them where they are by then.
 */
export class MapScene {
  private base: Stage | null = null;
  private overlay: Stage | null = null;
  private root: HTMLElement | null = null;
  private geography: Geography | null = null;
  private halftone: Halftone;
  private colors: Record<(typeof COLORS)[number], string> | null = null;
  private view: MapView = { x: 292, y: 178, scale: 3 };
  /** Where a running camera move will end. Quick zoom steps add up from here. */
  private goal: MapView = this.view;
  private lens = { x: 0, y: 0, strength: 0 };
  private subject: GridPoint[] = [];
  private following = true;
  private driftX = 0;
  private reveal = { value: 0 };
  private route: { points: [GridPoint, GridPoint]; drawn: { value: number }; flows: boolean } | null = null;
  private markers = new Map<HTMLElement, Marker | null>();
  private cameraTimer: ReturnType<typeof setTimeout> | undefined;
  private stopWatchingTheme = () => {};

  constructor(private readonly options: MapOptions) {
    this.halftone = new Halftone(options.pitch);
  }

  mount(root: HTMLElement, base: HTMLCanvasElement, overlay: HTMLCanvasElement): () => void {
    this.root = root;
    this.base = new Stage(base, this.paintBase, () => this.resize());
    this.overlay = new Stage(overlay, this.paintOverlay);
    this.stopWatchingTheme = onThemeChange(() => {
      this.colors = null;
      this.redraw();
    });
    return () => {
      this.stopWatchingTheme();
      clearTimeout(this.cameraTimer);
      gsap.killTweensOf([this.view, this.reveal, this.lens]);
      this.base?.destroy();
      this.overlay?.destroy();
      this.base = this.overlay = this.root = null;
    };
  }

  setGeography(geography: Geography): void {
    this.geography = geography;
    if (motionAllowed()) {
      gsap.fromTo(
        this.reveal,
        { value: 0 },
        { value: 1, duration: 1.5, ease: "power2.inOut", onUpdate: () => this.base?.invalidate() },
      );
    } else {
      this.reveal.value = 1;
      this.base?.invalidate();
    }
  }

  /** What the map is about. The camera frames it until someone moves the map. */
  setSubject(positions: Coordinates[]): void {
    const first = this.subject.length === 0;
    this.subject = positions.map(toGrid);
    this.following = true;
    if (!this.base?.width) return;
    if (first) this.place(this.frame());
    else this.fly(this.frame(), 0.9);
  }

  setRoute(route: { from: Coordinates; to: Coordinates; flows: boolean } | null): void {
    this.route = route && {
      points: [toGrid(route.from), toGrid(route.to)],
      drawn: { value: motionAllowed() ? 0 : 1 },
      flows: route.flows,
    };
    if (this.route && this.route.drawn.value === 0) {
      gsap.to(this.route.drawn, {
        value: 1,
        duration: 1.1,
        ease: "power2.inOut",
        onUpdate: () => this.overlay?.invalidate(),
      });
    }
    this.overlay?.invalidate();
  }

  addMarker(element: HTMLElement): () => void {
    this.markers.set(element, null);
    return () => {
      this.markers.get(element)?.glide?.cancel();
      this.markers.delete(element);
      this.overlay?.invalidate();
    };
  }

  /** Glides a marker to its new place over `seconds`, the time until the next one is due. */
  moveMarker(element: HTMLElement, place: Coordinates, seconds: number, hasTrail: boolean): void {
    if (!this.markers.has(element)) return;
    const to = toGrid(place);
    const marker = this.markers.get(element) ?? null;
    if (marker && marker.to.x === to.x && marker.to.y === to.y) return;

    const now = performance.now();
    const here = marker && positionAt(marker, now);
    const near = here !== null && Math.hypot(to.x - here.x, to.y - here.y) <= JUMP_CELLS;
    marker?.glide?.cancel();
    this.markers.set(element, {
      from: near && motionAllowed() ? here : to,
      to,
      startedAt: now,
      milliseconds: seconds * 1000,
      trail: near && hasTrail ? [...marker!.trail.slice(1 - TRAIL_LENGTH), here] : [],
      glide: null,
    });
    if (hasTrail) this.overlay?.invalidate();
    this.positionMarker(element, now);
    if (!this.cameraTimer) this.glideMarker(element, now);
  }

  /* ---------- Camera ---------- */

  /** Brings the subject back into view after someone has moved the map. */
  recentre(): void {
    this.following = true;
    this.fly(this.frame(), 0.9);
  }

  pan(dx: number, dy: number): void {
    this.following = false;
    gsap.killTweensOf(this.view);
    this.place({
      ...this.view,
      x: this.view.x - dx / this.view.scale,
      y: this.view.y - dy / this.view.scale,
    });
  }

  /** Lets go of a drag: the map keeps some of its speed, given in pixels per second. */
  release(vx: number, vy: number): void {
    if (Math.hypot(vx, vy) < 80 || !motionAllowed()) return;
    this.fly(
      {
        x: this.view.x - (vx * 0.18) / this.view.scale,
        y: this.view.y - (vy * 0.18) / this.view.scale,
        scale: this.view.scale,
      },
      0.7,
    );
  }

  /** Zooms by a factor while the point under (x, y) stays where it is. */
  zoom(factor: number, x = this.focus.x, y = this.focus.y, seconds = 0): void {
    this.following = false;
    const from = gsap.isTweening(this.view) ? this.goal : this.view;
    const scale = this.clampScale(from.scale * factor);
    const shift = 1 / from.scale - 1 / scale;
    const view = {
      x: from.x + (x - this.focus.x) * shift,
      y: from.y + (y - this.focus.y) * shift,
      scale,
    };
    if (seconds > 0) this.fly(view, seconds);
    else {
      gsap.killTweensOf(this.view);
      this.place(view);
    }
  }

  /** Slides the map sideways by some pixels without changing what it is centred on. */
  drift(pixels: number): void {
    this.driftX = pixels;
    this.redraw();
  }

  /** Dots swell around this point, or nowhere when it is null. */
  point(pointer: GridPoint | null): void {
    if (pointer) Object.assign(this.lens, pointer);
    gsap.to(this.lens, {
      strength: pointer && motionAllowed() ? 1 : 0,
      duration: 0.5,
      overwrite: true,
      onUpdate: () => this.base?.invalidate(),
    });
    this.base?.invalidate();
  }

  private fly(view: MapView, seconds: number): void {
    const target = this.clamp(view);
    this.goal = target;
    if (!motionAllowed()) return this.place(target);
    gsap.to(this.view, {
      ...target,
      duration: seconds,
      ease: "power3.out",
      overwrite: true,
      onUpdate: () => this.redraw(),
    });
  }

  private place(view: MapView): void {
    Object.assign(this.view, this.clamp(view));
    this.redraw();
  }

  /** The view that fits the whole subject between the insets. */
  private frame(): MapView {
    const insets = this.options.insets(this.base?.width ?? 0);
    const xs = this.subject.map(({ x }) => x);
    const ys = this.subject.map(({ y }) => y);
    if (xs.length === 0 || !this.base) return this.view;
    const [left, right] = [Math.min(...xs), Math.max(...xs)];
    const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
    const width = Math.max(40, this.base.width - insets.left - insets.right);
    const height = Math.max(40, this.base.height - insets.top - insets.bottom);
    return {
      x: (left + right) / 2,
      y: (top + bottom) / 2,
      scale: this.clampScale(Math.min(width / Math.max(1, right - left), height / Math.max(1, bottom - top))),
    };
  }

  private get focus(): GridPoint {
    const width = this.base?.width ?? 0;
    const height = this.base?.height ?? 0;
    const insets = this.options.insets(width);
    return {
      x: (width + insets.left - insets.right) / 2 + this.driftX,
      y: (height + insets.top - insets.bottom) / 2,
    };
  }

  private clampScale(scale: number): number {
    return Math.min(this.options.maxScale, Math.max(this.options.minScale, scale));
  }

  private clamp(view: MapView): MapView {
    return {
      x: Math.min(430, Math.max(120, view.x)),
      y: Math.min(300, Math.max(80, view.y)),
      scale: this.clampScale(view.scale),
    };
  }

  private resize(): void {
    if (this.following) Object.assign(this.view, this.clamp(this.frame()));
    this.redraw();
  }

  /* ---------- Drawing ---------- */

  /** The camera moved: everything has a new place on the screen. */
  private redraw(): void {
    this.base?.invalidate();
    this.overlay?.invalidate();
    const now = performance.now();
    for (const [element, marker] of this.markers) {
      marker?.glide?.cancel();
      this.positionMarker(element, now);
    }
    clearTimeout(this.cameraTimer);
    this.cameraTimer = setTimeout(() => {
      this.cameraTimer = undefined;
      const rested = performance.now();
      for (const element of this.markers.keys()) this.glideMarker(element, rested);
    }, CAMERA_REST_MS);
  }

  private toScreen({ x, y }: GridPoint): GridPoint {
    return {
      x: (x - this.view.x) * this.view.scale + this.focus.x,
      y: (y - this.view.y) * this.view.scale + this.focus.y,
    };
  }

  private positionMarker(element: HTMLElement, now: number): void {
    const marker = this.markers.get(element);
    if (!marker || !this.base?.width) return;
    element.style.transform = translate(this.toScreen(positionAt(marker, now)));
    element.dataset.placed = "";
  }

  /** Hands the rest of a marker's trip to the compositor. */
  private glideMarker(element: HTMLElement, now: number): void {
    const marker = this.markers.get(element);
    if (!marker || !this.base?.width) return;
    const remaining = marker.startedAt + marker.milliseconds - now;
    if (remaining <= 0 || marker.from === marker.to) return;
    const end = translate(this.toScreen(marker.to));
    marker.glide = element.animate(
      { transform: [translate(this.toScreen(positionAt(marker, now))), end] },
      { duration: remaining },
    );
    // Where the element stays once the glide is over.
    element.style.transform = end;
  }

  private palette() {
    this.colors ??= readColors(this.root!, COLORS);
    return this.colors;
  }

  private paintBase = (context: CanvasRenderingContext2D, { width, height }: Stage): boolean => {
    const colors = this.palette();
    this.halftone.draw(
      context,
      {
        width,
        height,
        focus: this.focus,
        view: this.view,
        reveal: this.reveal.value,
        lens: this.lens,
      },
      this.geography,
      {
        land: colors["map-land"],
        water: colors["map-water"],
        park: colors["map-park"],
        road: colors["map-road"],
      },
    );
    return false;
  };

  private paintOverlay = (context: CanvasRenderingContext2D, stage: Stage, time: number): boolean => {
    context.clearRect(0, 0, stage.width, stage.height);
    if (this.options.labels) this.paintLabels(context, stage);
    this.paintTrails(context);
    return this.paintRoute(context, time);
  };

  private paintLabels(context: CanvasRenderingContext2D, { width, height }: Stage): void {
    const colors = this.palette();
    const insets = this.options.insets(width);
    context.font = `600 11px ${getComputedStyle(this.root!).fontFamily}`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineJoin = "round";
    context.lineWidth = 7;
    context.strokeStyle = colors["map-ground"];
    context.fillStyle = colors["map-label"];
    const now = performance.now();
    const pins = [...this.markers.values()].flatMap((marker) =>
      marker ? [this.toScreen(positionAt(marker, now))] : [],
    );
    for (const place of PLACES) {
      if (place.minor && this.view.scale < MINOR_LABELS_FROM_SCALE) continue;
      const { x, y } = this.toScreen(place);
      const reach = place.name.length * 3.2 + 6;
      // Half a name reads as a mistake, whether a panel, an edge or a marker hides the rest.
      if (x - reach < insets.left || x + reach > width - insets.right) continue;
      if (y < insets.top || y > height - insets.bottom) continue;
      if (pins.some((pin) => Math.abs(pin.x - x) < reach + 14 && Math.abs(pin.y - y) < 24)) continue;
      context.strokeText(place.name, x, y);
      context.fillText(place.name, x, y);
    }
  }

  private paintTrails(context: CanvasRenderingContext2D): void {
    context.fillStyle = this.palette()["map-route"];
    for (const marker of this.markers.values()) {
      const trail = marker?.trail ?? [];
      trail.forEach((point, index) => {
        const { x, y } = this.toScreen(point);
        const age = (index + TRAIL_LENGTH - trail.length + 1) / TRAIL_LENGTH;
        context.globalAlpha = age * 0.9;
        context.beginPath();
        disc(context, x, y, 0.8 + age * 1.7);
        context.fill();
      });
    }
    context.globalAlpha = 1;
  }

  /** A gentle arc of dots. When the job is under way they travel along it. */
  private paintRoute(context: CanvasRenderingContext2D, time: number): boolean {
    if (!this.route) return false;
    const [from, to] = this.route.points.map((point) => this.toScreen(point));
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const bend = length * 0.16;
    const control = {
      x: (from.x + to.x) / 2 + ((to.y - from.y) / (length || 1)) * bend,
      y: (from.y + to.y) / 2 - ((to.x - from.x) / (length || 1)) * bend,
    };
    const moving = this.route.flows && motionAllowed();
    const count = Math.max(2, Math.round(length / 9));
    const phase = moving ? (time / 900) % 1 : 0;
    context.fillStyle = this.palette()["map-route"];
    context.beginPath();
    for (let index = 0; index < count; index += 1) {
      const t = (index + phase) / count;
      if (t > this.route.drawn.value) break;
      const x = (1 - t) ** 2 * from.x + 2 * (1 - t) * t * control.x + t ** 2 * to.x;
      const y = (1 - t) ** 2 * from.y + 2 * (1 - t) * t * control.y + t ** 2 * to.y;
      disc(context, x, y, 2.2);
    }
    context.fill();
    return moving;
  }
}

function positionAt({ from, to, startedAt, milliseconds }: Marker, now: number): GridPoint {
  const progress = milliseconds > 0 ? Math.min(1, (now - startedAt) / milliseconds) : 1;
  return { x: from.x + (to.x - from.x) * progress, y: from.y + (to.y - from.y) * progress };
}

function translate({ x, y }: GridPoint): string {
  return `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
}
