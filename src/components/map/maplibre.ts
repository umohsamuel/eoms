import { LngLatBounds, Map as MapLibre, Marker, setWorkerUrl, type GeoJSONSource } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { MAP_STYLES, MAP_ZOOM, SERVICE_AREA } from "@/constants/map";
import { motionAllowed } from "@/lib/motion";
import type { Coordinates } from "@/types/geo";
import type { MapEngine, MapEngineOptions, MapMarkerHandle, StreetsState } from "./map-engine";
import { prepareStyle, ROUTE_SOURCE, routeData } from "./map-style";

setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());

const CAMERA_MS = 900;
const ZOOM_MS = 250;

export function openMap(container: HTMLElement, options: MapEngineOptions): MapEngine {
  const { label, gestures, padding, onStreets } = options;
  const map = new MapLibre({
    container,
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
  let framed = false;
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

  const frame = (duration: number) => {
    // A zoom that is still gliding to its end would cancel this one.
    map.stop();
    const bounds = subject.reduce((box, { lng, lat }) => box.extend([lng, lat]), new LngLatBounds());
    map.fitBounds(bounds, {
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
      frame(framed ? CAMERA_MS : 0);
      framed = true;
    },
    setRoute: (route) => {
      line = routeData(route);
      map.getSource<GeoJSONSource>(ROUTE_SOURCE)?.setData(line);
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
     * starts where the marker was and slides after it, which the browser does off the main thread.
     */
    moveTo: (next, glideSeconds) => {
      const offset = new DOMMatrixReadOnly(getComputedStyle(content).transform);
      const before = map.project(marker.getLngLat());
      marker.setLngLat(next);
      const after = map.project(marker.getLngLat());
      const x = before.x + offset.e - after.x;
      const y = before.y + offset.f - after.y;
      settle();
      if (glideSeconds === 0 || (x === 0 && y === 0) || !motionAllowed()) return;
      glide = content.animate(
        { transform: [`translate(${x}px, ${y}px)`, "none"] },
        { duration: glideSeconds * 1000 },
      );
    },
  };
}
