import type { StyleSpecification } from "maplibre-gl";
import { describe, expect, it } from "vitest";
import { glideFrames } from "@/components/map/glide";
import { prepareStyle, routeData } from "@/components/map/map-style";
import { closeUp } from "@/lib/geo";

const CAMDEN = { lat: 51.5414, lng: -0.1466 };
const PADDINGTON = { lat: 51.5154, lng: -0.1755 };

const layer = (id: string, type: string, paint = {}) => ({ id, type, source: "tiles", paint });
const style = {
  version: 8,
  sources: {},
  layers: [
    layer("water", "fill", { "fill-color": "black" }),
    layer("water_name", "symbol"),
    layer("landcover_wood", "fill", { "fill-pattern": "wood-pattern" }),
    layer("highway_minor", "line", { "line-color": "black", "line-opacity": 0.9 }),
    layer("road_shield_us", "symbol"),
    layer("place_city", "symbol"),
  ],
} as unknown as StyleSpecification;

describe("the street map's style", () => {
  const route = routeData({ done: [], now: [CAMDEN, PADDINGTON], next: [PADDINGTON] });

  it("draws the route above every street and below the place names", () => {
    const ids = prepareStyle(style, "light", route).layers.map(({ id }) => id);
    expect(ids.indexOf("route-casing")).toBeGreaterThan(ids.indexOf("highway_minor"));
    expect(ids.slice(-2)).toEqual(["route", "place_city"]);
  });

  it("keeps the route when the theme changes", () => {
    for (const theme of ["light", "dark"] as const) {
      expect(prepareStyle(style, theme, route).sources.route).toMatchObject({ data: route });
    }
  });

  it("recolours the dark style only, and keeps the rest of each layer", () => {
    const street = (theme: "light" | "dark") =>
      prepareStyle(style, theme, route).layers.find(({ id }) => id === "highway_minor")!.paint;
    expect(street("light")).toEqual({ "line-color": "black", "line-opacity": 0.9 });
    expect(street("dark")).toEqual({
      "line-color": expect.stringMatching(/^#/),
      "line-opacity": 0.9,
    });
  });

  it("asks for no image that the style does not have", () => {
    const { layers } = prepareStyle(style, "dark", route);
    expect(layers.map(({ id }) => id)).not.toContain("road_shield_us");
    expect(JSON.stringify(layers)).not.toContain("wood-pattern");
  });

  it("draws a line for every part of the route that leads anywhere", () => {
    expect(route).toMatchObject({ features: [{ properties: { part: "now" } }] });
    expect(routeData(null)).toMatchObject({ features: [] });
  });
});

describe("the view around a courier", () => {
  it("does not move the camera for every step that a courier takes", () => {
    const aFewMetersOn = { lat: CAMDEN.lat + 0.0002, lng: CAMDEN.lng - 0.0002 };
    expect(closeUp(aFewMetersOn)).toEqual(closeUp(CAMDEN));
    expect(closeUp(PADDINGTON)).not.toEqual(closeUp(CAMDEN));
  });
});

describe("a marker on its way", () => {
  it("passes every corner at a steady speed", () => {
    const frames = glideFrames([{ x: -30, y: -10 }, { x: 0, y: -10 }, { x: 0, y: 0 }])!;
    expect(frames.map(({ offset }) => offset)).toEqual([0, 0.75, 1]);
    expect(frames[1].transform).toBe("translate(0px, -10px)");
  });

  it("does not move without a distance to cover", () => {
    expect(glideFrames([{ x: 0, y: 0 }])).toBeNull();
  });
});
