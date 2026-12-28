import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decodeGeography, toGrid } from "@/lib/map/geography";
import { OperationsStore } from "@/server/store";

const map = decodeGeography(readFileSync("src/lib/map/london.bin"));

const PLACES = {
  towerBridge: { lat: 51.5055, lng: -0.0754 },
  hydePark: { lat: 51.5087, lng: -0.1637 },
  coventGarden: { lat: 51.5117, lng: -0.124 },
};
const cover = (place: keyof typeof PLACES) => {
  const { x, y } = toGrid(PLACES[place]);
  return { water: map.water.around(x, y, 2), park: map.parks.around(x, y, 2) };
};

describe("the shipped map", () => {
  it("puts the river, the parks and the streets where they are", () => {
    expect(cover("towerBridge").water).toBeGreaterThan(0.7);
    expect(cover("hydePark").park).toBeCloseTo(1);
    expect(cover("coventGarden").park).toBeCloseTo(0);
    expect(cover("coventGarden").water).toBeCloseTo(0);
    expect(map.roads.length).toBeGreaterThan(1_000);
  });

  it("covers every place and provider in the seed data", () => {
    const store = new OperationsStore();
    const positions = [
      ...store.listAllRequests().flatMap(({ pickup, destination }) => [pickup, destination]),
      ...store.listProviders().map(({ position }) => position),
    ];
    for (const { x, y } of positions.map(toGrid)) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(map.columns);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(map.rows);
    }
  });
});
