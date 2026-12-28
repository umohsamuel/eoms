import type { MapScene } from "./scene";

const WHEEL_SPEED = 0.0018;
/** Trackpads report a pinch as a wheel event with the Ctrl key and small steps. */
const PINCH_SPEED = 0.012;
const KEY_PAN = 80;
const KEY_ZOOM = 1.35;

/**
 * Drag, wheel, pinch and arrow keys for a map. A `cooperative` map sits in a
 * page that scrolls, so it leaves one-finger drags and the plain wheel to it.
 */
export function attachGestures(
  element: HTMLElement,
  scene: MapScene,
  cooperative: boolean,
): () => void {
  const listeners = new AbortController();
  const { signal } = listeners;
  const pointers = new Map<number, { x: number; y: number }>();
  let speed = { x: 0, y: 0 };
  let movedAt = 0;

  const local = (event: MouseEvent) => {
    const box = element.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  element.style.touchAction = cooperative ? "pan-x pan-y" : "none";

  element.addEventListener(
    "pointerdown",
    (event) => {
      const onControl = event.target instanceof Element && event.target.closest("button, a");
      if (event.button !== 0 || onControl) return;
      pointers.set(event.pointerId, local(event));
      speed = { x: 0, y: 0 };
      movedAt = event.timeStamp;
      element.setPointerCapture(event.pointerId);
      element.dataset.dragging = "";
    },
    { signal },
  );

  element.addEventListener(
    "pointermove",
    (event) => {
      const previous = pointers.get(event.pointerId);
      if (!previous) return;
      const current = local(event);
      const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1];
      if (other) {
        const before = Math.hypot(previous.x - other.x, previous.y - other.y);
        const after = Math.hypot(current.x - other.x, current.y - other.y);
        scene.pan((current.x - previous.x) / 2, (current.y - previous.y) / 2);
        scene.zoom(after / (before || 1), (current.x + other.x) / 2, (current.y + other.y) / 2);
      } else {
        const dx = current.x - previous.x;
        const dy = current.y - previous.y;
        const elapsed = Math.max(1, event.timeStamp - movedAt) / 1000;
        speed = { x: speed.x * 0.6 + (dx / elapsed) * 0.4, y: speed.y * 0.6 + (dy / elapsed) * 0.4 };
        scene.pan(dx, dy);
      }
      movedAt = event.timeStamp;
      pointers.set(event.pointerId, current);
    },
    { signal },
  );

  const end = (event: PointerEvent) => {
    if (!pointers.delete(event.pointerId) || pointers.size > 0) return;
    delete element.dataset.dragging;
    // Holding still before letting go means the map should stay put.
    if (event.type === "pointerup" && event.timeStamp - movedAt < 60) scene.release(speed.x, speed.y);
  };
  element.addEventListener("pointerup", end, { signal });
  element.addEventListener("pointercancel", end, { signal });

  element.addEventListener(
    "wheel",
    (event) => {
      if (cooperative && !event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const { x, y } = local(event);
      const step = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * 32 : event.deltaY;
      const pinch = event.ctrlKey && Math.abs(step) < 40;
      scene.zoom(Math.exp(-step * (pinch ? PINCH_SPEED : WHEEL_SPEED)), x, y, pinch ? 0 : 0.28);
    },
    { signal, passive: false },
  );

  element.addEventListener(
    "keydown",
    (event) => {
      if (event.target !== element) return;
      const pan = {
        ArrowLeft: [KEY_PAN, 0],
        ArrowRight: [-KEY_PAN, 0],
        ArrowUp: [0, KEY_PAN],
        ArrowDown: [0, -KEY_PAN],
      }[event.key];
      if (pan) scene.pan(pan[0], pan[1]);
      else if (event.key === "+" || event.key === "=") scene.zoom(KEY_ZOOM);
      else if (event.key === "-") scene.zoom(1 / KEY_ZOOM);
      else return;
      event.preventDefault();
    },
    { signal },
  );

  return () => listeners.abort();
}
