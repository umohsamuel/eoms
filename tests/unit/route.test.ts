import { describe, expect, it } from "vitest";
import { metersBetween } from "@/lib/geo";
import { pathLength, slicePath } from "@/lib/path";
import { routeParts } from "@/lib/route-parts";
import { PLACES } from "@/server/places";
import { findStreetRoute } from "@/server/street-routes";
import type { JobStage, Provider } from "@/types/providers";

/** Two streets of about 111 meters, with a corner in between. */
const [START, CORNER, END] = [
  { lat: 0, lng: 0 },
  { lat: 0, lng: 0.001 },
  { lat: 0.001, lng: 0.001 },
];
const PATH = [START, CORNER, END];

describe("a path", () => {
  it("is as long as its streets, not as the straight line", () => {
    expect(pathLength(PATH)).toBeCloseTo(222.4, 0);
    expect(metersBetween(START, END)).toBeCloseTo(157.3, 0);
    expect(pathLength([START])).toBe(0);
  });

  it("keeps its corners when it is cut", () => {
    const part = slicePath(PATH, 55.6, 166.8);
    expect(part).toEqual([{ lat: 0, lng: 0.0005 }, CORNER, { lat: 0.0005, lng: 0.001 }]);
  });

  it("ends where it ends", () => {
    expect(slicePath(PATH, 0, Infinity)).toEqual(PATH);
    expect(slicePath(PATH, 1_000, 2_000)).toEqual([END]);
    expect(slicePath(PATH, 0, 0)).toEqual([START]);
  });
});

describe("the route of a job", () => {
  const DEPOT = { lat: 0, lng: -0.001 };
  const toPickup = [DEPOT, START];
  const courier = (stage: JobStage | null, driven: number, trail = [START]) =>
    ({ stage, trail, leg: { driven } }) as Provider;

  it("is still to come without a courier", () => {
    expect(routeParts(PATH)).toEqual({ done: [], now: [], next: PATH });
  });

  it("starts with the way to the pickup", () => {
    const { done, now, next } = routeParts(PATH, toPickup, courier("to_pickup", 55.6));
    expect(done).toEqual([]);
    expect(now).toEqual([{ lat: 0, lng: -0.0005 }, START]);
    expect(next).toEqual(PATH);
  });

  it("is cut behind the marker, which still has the latest stretch to cover", () => {
    const latest = slicePath(PATH, 55.6, 166.8);
    const { done, now, next } = routeParts(PATH, [], courier("to_destination", 166.8, latest));
    expect(done.at(-1)).toEqual({ lat: 0, lng: 0.0005 });
    expect(now[0]).toEqual({ lat: 0, lng: 0.0005 });
    expect(now.at(-1)).toEqual(END);
    expect(next).toEqual([]);
  });

  it("is all done at the destination", () => {
    const { done, now } = routeParts(PATH, [], courier("at_destination", 223));
    expect(done).toEqual(PATH);
    expect(now).toEqual([END]);
  });
});

describe("the streets of the mock data", () => {
  it("connect every place with every other", () => {
    for (const from of PLACES) {
      for (const to of PLACES) {
        const path = findStreetRoute(from, to)!;
        expect(metersBetween(path[0], from), `${from.label} to ${to.label}`).toBe(0);
        expect(metersBetween(path.at(-1)!, to), `${from.label} to ${to.label}`).toBe(0);
      }
    }
  });
});
