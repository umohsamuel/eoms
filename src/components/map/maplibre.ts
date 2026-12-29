import {
  LngLatBounds,
  Map as MapLibre,
  Marker,
  Point,
  setWorkerUrl,
  type GeoJSONSource,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { MAP_STYLES, MAP_ZOOM, SERVICE_AREA } from "@/constants/map";
import { samePoint } from "@/lib/geo";
import { motionAllowed } from "@/lib/motion";
import type { Coordinates } from "@/types/geo";
import { glideFrames } from "./glide";
import type { MapEngine, MapEngineOptions, MapMarkerHandle, StreetsState } from "./map-engine";
import { prepareStyle, ROUTE_SOURCE, routeData } from "./map-style";

setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());

const CAMERA_MS = 900;
const ZOOM_MS = 250;

const boundsOf = (places: Coordinates[]) =>
  places.reduce((box, { lng, lat }) => box.extend([lng, lat]), new LngLatBounds());

export function openMap(container: HTMLElement, options: MapEngineOptions): MapEngine {
  const { label, gestures, padding, onStreets } = options;
  const map = new MapLibre({
    container,
    bounds: boundsOf(SERVICE_AREA),
    fitBoundsOptions: { padding: padding(container.clientWidth) },
    locale: { "Map.Title": label },
    attributionControl: false,
    interactive: gestures !== "none",
    cooperativeGestures: gestures === "cooperative",
    dragRotate: false,
    touchPitch: false,
    minZoom: MAP_ZOOM.min,
    maxZoom: MAP_ZOOM.max,
  });
  map.keyboard.disableRotation();
  map.touchZoomRotate.disableRotation();

  let theme: keyof typeof MAP_STYLES = "light";
  let subject = SERVICE_AREA;
  let line = routeData(null);
  /** The camera stays on the subject until someone moves the map. */
  let following = true;
  let streets: StreetsState = "loading";

  const loadStyle = () => {
    if (streets === "failed") {
      // MapLibre waits for the style before this one, and that will never come.
      map.setStyle(null);
      onStreets("loading");
    }
    streets = "loading";
    const wanted = theme;
    map.setStyle(MAP_STYLES[wanted], {
      diff: false,
      transformStyle: (_, next) => prepareStyle(next, wanted, line),
    });
  };
  const settle = (outcome: "shown" | "failed") => {
    if (streets !== "loading") return;
    streets = outcome;
    onStreets(outcome);
  };

  const frame = (duration: number, places = subject) => {
    // A zoom that is still gliding to its end would cancel this one.
    map.stop();
    map.fitBounds(boundsOf(places), {
      padding: padding(container.clientWidth),
      maxZoom: MAP_ZOOM.closest,
      linear: true,
      duration,
    });
  };

  map.on("movestart", ({ originalEvent }) => {
    if (originalEvent) following = false;
  });
  map.on("resize", () => {
    if (following) frame(0);
  });
  map.on("idle", () => settle("shown"));
  map.on("error", ({ error }) => {
    console.error(error);
    settle("failed");
  });

  return {
    setTheme: (next) => {
      theme = next;
      loadStyle();
    },
    reload: loadStyle,
    setSubject: (places) => {
      subject = places;
      following = true;
      frame(streets === "shown" ? CAMERA_MS : 0);
    },
    setRoute: (route) => {
      line = routeData(route);
      map.getSource<GeoJSONSource>(ROUTE_SOURCE)?.setData(line);
    },
    zoom: () => map.getZoom(),
    onZoom: (listener) => {
      map.on("zoom", listener);
      return () => void map.off("zoom", listener);
    },
    show: (places) => {
      following = false;
      frame(CAMERA_MS, places);
      // The button that was pressed is about to go. Someone using the keyboard continues on the map.
      if (document.activeElement?.matches(":focus-visible")) {
        map.getCanvas().focus({ preventScroll: true });
      }
    },
    zoomIn: () => {
      following = false;
      map.stop().zoomIn({ duration: ZOOM_MS });
    },
    zoomOut: () => {
      following = false;
      map.stop().zoomOut({ duration: ZOOM_MS });
    },
    recentre: () => {
      following = true;
      frame(CAMERA_MS);
    },
    setCooperative: (on) => {
      if (on) map.cooperativeGestures.enable();
      else map.cooperativeGestures.disable();
    },
    createMarker: (position, anchor) => createMarker(map, position, anchor),
    remove: () => map.remove(),
  };
}

function createMarker(
  map: MapLibre,
  position: Coordinates,
  anchor: "center" | "bottom",
): MapMarkerHandle {
  const element = document.createElement("div");
  const content = element.appendChild(document.createElement("div"));
  const marker = new Marker({ element, anchor }).setLngLat(position);
  let glide: Animation | undefined;
  const settle = () => glide?.cancel();

  return {
    content,
    show: () => {
      marker.addTo(map);
      map.on("zoomstart", settle);
    },
    hide: () => {
      map.off("zoomstart", settle);
      settle();
      marker.remove();
    },
    /*
     * The marker itself moves at once, so it stays right while the map is dragged. Its content
     * starts where the marker was and drives after it, which the browser does off the main thread.
     */
    moveAlong: (path, seconds) => {
      const before = marker.getLngLat();
      const end = path.at(-1)!;
      if (samePoint(before, end)) return;
      const { e, f } = new DOMMatrixReadOnly(getComputedStyle(content).transform);
      const goal = map.project(end);
      const shown = map.project(before).add(new Point(e, f)).sub(goal);
      const points = path.map((point) => map.project(point).sub(goal));
      marker.setLngLat(end);
      settle();
      if (seconds === 0 || !motionAllowed()) return;
      // After a gap in the reports it starts at the path, instead of crossing the houses to get there.
      const near = shown.dist(points[0]) < points[0].mag() / 2;
      const frames = glideFrames(near ? [shown, ...points] : points);
      if (frames) glide = content.animate(frames, { duration: seconds * 1000 });
    },
  };
}
