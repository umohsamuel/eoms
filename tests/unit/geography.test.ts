import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { decodeGeography, toGrid } from "@/features/auth/dot-map/geography";

it("has the river, the parks and the streets of London where they are", () => {
  const { water, parks, roads } = decodeGeography(
    readFileSync("src/features/auth/dot-map/london.bin"),
  );
  const cover = (lat: number, lng: number) => {
    const { x, y } = toGrid({ lat, lng });
    return { water: water.around(x, y, 2), park: parks.around(x, y, 2) };
  };
  const towerBridge = cover(51.5055, -0.0754);
  const hydePark = cover(51.5087, -0.1637);
  const coventGarden = cover(51.5117, -0.124);

  expect(towerBridge.water).toBeGreaterThan(0.7);
  expect(hydePark.park).toBeCloseTo(1);
  expect(coventGarden.park).toBeCloseTo(0);
  expect(coventGarden.water).toBeCloseTo(0);
  expect(roads.length).toBeGreaterThan(1_000);
});
