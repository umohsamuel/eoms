import type {
  FilterSpecification,
  GeoJSONSourceSpecification,
  LayerSpecification,
  StyleSpecification,
} from "maplibre-gl";
import type { Theme } from "@/hooks/use-theme";
import type { RouteParts } from "@/types/geo";

export const ROUTE_SOURCE = "route";

type RouteData = Exclude<GeoJSONSourceSpecification["data"], string>;
type Changes = {
  paint?: Record<string, unknown>;
  layout?: Record<string, unknown>;
  filter?: unknown;
  "source-layer"?: string;
};

/** These draw American road signs, and log a warning for every road without a number. */
const UNUSED_LAYERS = new Set([
  "highway-shield-non-us",
  "highway-shield-us-interstate",
  "road_shield_us",
]);

const NIGHT = {
  land: "#1c2925",
  water: "#0c1f2e",
  park: "#243a30",
  building: "#23332d",
  casing: "#16211d",
  street: "#2f423a",
  road: "#41584d",
  motorway: "#5a7467",
  rail: "#30413a",
  label: "#b3c6bc",
  city: "#eef5f0",
};

const label = (color: string, size: number): Changes => ({
  paint: { "text-color": color, "text-halo-color": NIGHT.casing, "text-halo-width": 1.4 },
  layout: { "text-size": size },
});
const line = (color: string): Changes => ({ paint: { "line-color": color } });
const fill = (color: string): Changes => ({ paint: { "fill-color": color } });

/** The dark style is close to black on black. This gives it the contrast of a normal night map. */
const NIGHT_LAYERS: Record<string, Changes> = {
  background: { paint: { "background-color": NIGHT.land } },
  water: fill(NIGHT.water),
  waterway: line(NIGHT.water),
  water_name: label("#7fa6c4", 12),
  landcover_wood: fill(NIGHT.park),
  // The style looks for parks in a layer that the tiles do not have.
  landuse_park: {
    ...fill(NIGHT.park),
    "source-layer": "landcover",
    filter: ["==", ["get", "class"], "grass"],
  },
  landuse_residential: fill(NIGHT.land),
  building: { paint: { "fill-color": NIGHT.building, "fill-outline-color": NIGHT.casing } },
  road_area_pier: fill(NIGHT.land),
  road_pier: line(NIGHT.land),
  highway_path: line(NIGHT.street),
  highway_minor: line(NIGHT.street),
  highway_major_casing: line(NIGHT.casing),
  highway_major_inner: line(NIGHT.road),
  highway_major_subtle: line(NIGHT.road),
  highway_motorway_casing: line(NIGHT.casing),
  highway_motorway_inner: line(NIGHT.motorway),
  highway_motorway_subtle: line(NIGHT.motorway),
  railway: line(NIGHT.rail),
  railway_dashline: line(NIGHT.land),
  railway_minor: line(NIGHT.rail),
  railway_transit: line(NIGHT.rail),
  highway_name_other: label(NIGHT.label, 11),
  highway_name_motorway: label(NIGHT.label, 11),
  place_other: label(NIGHT.label, 11),
  place_suburb: label(NIGHT.label, 12),
  place_village: label(NIGHT.label, 12),
  place_town: label(NIGHT.city, 14),
  place_city: label(NIGHT.city, 15),
  place_city_large: label(NIGHT.city, 17),
};

const ROUTE_COLORS = {
  light: { now: "#5b3fd1", rest: "#10261f", casing: "#ffffff" },
  dark: { now: "#b9a6ff", rest: "#e4efe7", casing: NIGHT.casing },
};

export function prepareStyle(style: StyleSpecification, theme: Theme, route: RouteData) {
  const base = style.layers.filter(({ id }) => !UNUSED_LAYERS.has(id));
  const layers = theme === "dark" ? base.map(recolour) : base;
  const aboveStreets = layers.findLastIndex(({ type }) => type !== "symbol") + 1;
  return {
    ...style,
    sources: { ...style.sources, [ROUTE_SOURCE]: { type: "geojson" as const, data: route } },
    layers: layers.toSpliced(aboveStreets, 0, ...routeLayers(theme)),
  };
}

export function routeData(route: RouteParts | null): RouteData {
  const lines = Object.entries(route ?? {}).filter(([, path]) => path.length > 1);
  return {
    type: "FeatureCollection",
    features: lines.map(([part, path]) => ({
      type: "Feature",
      properties: { part },
      geometry: { type: "LineString", coordinates: path.map(({ lng, lat }) => [lng, lat]) },
    })),
  };
}

function recolour(layer: LayerSpecification): LayerSpecification {
  const changes = NIGHT_LAYERS[layer.id];
  if (!changes) return layer;
  const { paint: colors, layout, ...rest } = changes;
  const paint: Record<string, unknown> = { ...layer.paint, ...colors };
  // The pattern for woods is not among the images that come with the style.
  delete paint["fill-pattern"];
  return { ...layer, ...rest, paint, layout: { ...layer.layout, ...layout } } as LayerSpecification;
}

/** Bold and coloured for where the courier is going now, faint for what is done, dashed for what is to come. */
function routeLayers(theme: Theme): LayerSpecification[] {
  const { now, rest, casing } = ROUTE_COLORS[theme];
  const round = { "line-cap": "round", "line-join": "round" } as const;
  const ofPart = (part: keyof RouteParts): FilterSpecification => ["==", ["get", "part"], part];
  return [
    {
      id: "route-casing",
      type: "line",
      source: ROUTE_SOURCE,
      layout: round,
      paint: { "line-color": casing, "line-width": 8, "line-opacity": 0.85 },
    },
    {
      id: "route-done",
      type: "line",
      source: ROUTE_SOURCE,
      filter: ofPart("done"),
      layout: round,
      paint: { "line-color": rest, "line-width": 4, "line-opacity": 0.45 },
    },
    {
      id: "route-next",
      type: "line",
      source: ROUTE_SOURCE,
      filter: ofPart("next"),
      paint: { "line-color": rest, "line-width": 4, "line-dasharray": [1.5, 1] },
    },
    {
      id: "route",
      type: "line",
      source: ROUTE_SOURCE,
      filter: ofPart("now"),
      layout: round,
      paint: { "line-color": now, "line-width": 5 },
    },
  ];
}
