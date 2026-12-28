import { createContext, useContext } from "react";
import type { Theme } from "@/hooks/use-theme";
import type { Coordinates } from "@/types/geo";

export type Padding = { top: number; right: number; bottom: number; left: number };
export type MapRoute = { from: Coordinates; to: Coordinates };
export type MarkerAnchor = "center" | "bottom";

/** "free" pans at once, "cooperative" leaves scrolling to the page, "none" is a picture. */
export type Gestures = "free" | "cooperative" | "none";

/**
 * What the app needs from a map. Only `maplibre.ts` knows the library behind it, so another
 * provider, such as Google Maps, is one more file that returns this.
 */
export type MapEngine = {
  createMarker: (position: Coordinates, anchor: MarkerAnchor) => MapMarkerHandle;
  setSubject: (places: Coordinates[]) => void;
  setRoute: (route: MapRoute | null) => void;
  setTheme: (theme: Theme) => void;
  reload: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  recentre: () => void;
  remove: () => void;
};

export type MapMarkerHandle = {
  /** The element to put the marker's content in. */
  content: HTMLElement;
  show: () => void;
  hide: () => void;
  moveTo: (position: Coordinates, glideSeconds: number) => void;
};

export type StreetsState = "loading" | "shown" | "failed";

export type MapEngineOptions = {
  label: string;
  gestures: Gestures;
  padding: (width: number) => Padding;
  onStreets: (state: StreetsState) => void;
};

/** `null` until the map has loaded. */
export const MapContext = createContext<MapEngine | null>(null);
export const useMap = () => useContext(MapContext);
