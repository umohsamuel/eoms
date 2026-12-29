import { describe, expect, it } from "vitest";
import { groupOverlapping } from "@/lib/cluster";

const at = (id: string, lat: number, lng: number) => ({ id, position: { lat, lng } });
const SOHO = at("soho", 51.5136, -0.1365);
const COVENT_GARDEN = at("covent-garden", 51.5117, -0.124);
const GREENWICH = at("greenwich", 51.4826, 0.0077);

const ids = (zoom: number, items = [SOHO, COVENT_GARDEN, GREENWICH]) =>
  groupOverlapping(items, zoom, 30).map((group) => group.map(({ id }) => id));

describe("grouping markers", () => {
  it("groups neighbours when zoomed out, and separates them when zoomed in", () => {
    expect(ids(10)).toEqual([["soho", "covent-garden"], ["greenwich"]]);
    expect(ids(14)).toEqual([["soho"], ["covent-garden"], ["greenwich"]]);
  });

  it("measures distances the way the map draws them", () => {
    // 0.0125 degrees at zoom 12: 512 * 2^12 * 0.0125 / 360 = 72.8 pixels to the side.
    const pair = [at("a", 51.5, 0), at("b", 51.5, 0.0125)];
    expect(groupOverlapping(pair, 12, 72)).toHaveLength(2);
    expect(groupOverlapping(pair, 12, 73)).toHaveLength(1);
  });

  it("keeps everyone, however many there are", () => {
    const crowd = Array.from({ length: 50 }, (_, index) => at(`${index}`, 51.5, index / 200));
    expect(groupOverlapping(crowd, 11, 30).flat()).toHaveLength(50);
  });
});
