import { preload } from "react-dom";
import { MAP_STYLES, TILE_INDEX } from "@/constants/map";
import { currentTheme } from "@/hooks/use-theme";

/**
 * Loads the map library, and with it what the library would ask for afterwards, one after
 * the other. On a first visit the streets appear up to a second sooner that way.
 */
export function loadMap() {
  for (const url of [MAP_STYLES[currentTheme()], TILE_INDEX]) {
    preload(url, { as: "fetch", crossOrigin: "anonymous" });
  }
  return import("./maplibre");
}
