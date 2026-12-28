/**
 * Builds src/server/street-routes.json, the way from each place of the mock data to every other.
 *
 *   node scripts/build-street-routes.mjs
 *
 * Run it after a change to src/server/places.ts. The routes come from the OpenStreetMap routing
 * server of FOSSGIS, which allows one request a second and no heavy use. So one request asks for a
 * tour from a place to all the others and back, which is up to thirty routes at once.
 *
 * Each route is a string in the encoded polyline format of Google Maps, with five decimals.
 */
import { writeFileSync } from "node:fs";
import { PLACES } from "../src/server/places.ts";
import { simplify } from "./simplify.mjs";

const SERVER = "https://routing.openstreetmap.de/routed-car/route/v1/driving";
const OPTIONS = "overview=false&steps=true&geometries=geojson&continue_straight=false";
const PAUSE_MS = 1_500;
const TOLERANCE_METERS = 1.5;

const METERS_PER_DEGREE = 111_195;
const shrink = Math.cos((51.5 * Math.PI) / 180);
const toMeters = ([lng, lat]) => [lng * shrink * METERS_PER_DEGREE, lat * METERS_PER_DEGREE];
const toDegrees = ([x, y]) => [x / shrink / METERS_PER_DEGREE, y / METERS_PER_DEGREE];

async function drive(tour) {
  const stops = tour.map(({ lng, lat }) => `${lng},${lat}`).join(";");
  const response = await fetch(`${SERVER}/${stops}?${OPTIONS}`, {
    headers: { "user-agent": "mock-route-builder/1.0" },
  });
  const { code, message, routes } = await response.json();
  if (code !== "Ok") throw new Error(`${response.status} ${code}: ${message}`);
  return routes[0].legs.map(({ steps }) => steps.flatMap(({ geometry }) => geometry.coordinates));
}

function encode(points) {
  let text = "";
  let previous = [0, 0];
  for (const [lng, lat] of points) {
    const point = [Math.round(lat * 1e5), Math.round(lng * 1e5)];
    for (const axis of [0, 1]) {
      const step = point[axis] - previous[axis];
      let rest = step < 0 ? ~(step << 1) : step << 1;
      for (; rest >= 32; rest >>= 5) text += String.fromCharCode((rest & 31) + 95);
      text += String.fromCharCode(rest + 63);
    }
    previous = point;
  }
  return text;
}

function toLine(from, to, points) {
  const line = simplify(points.map(toMeters), TOLERANCE_METERS).map(toDegrees);
  return encode([[from.lng, from.lat], ...line.slice(1, -1), [to.lng, to.lat]]);
}

const routes = Object.fromEntries(PLACES.map(({ label }) => [label, {}]));
for (const [index, home] of PLACES.slice(0, -1).entries()) {
  if (index > 0) await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
  const others = PLACES.slice(index + 1);
  const legs = await drive([home, ...others.flatMap((other) => [other, home])]);
  others.forEach((other, i) => {
    routes[home.label][other.label] = toLine(home, other, legs[i * 2]);
    routes[other.label][home.label] = toLine(other, home, legs[i * 2 + 1]);
  });
  console.log(`${home.label}: ${legs.length} routes`);
}

writeFileSync(
  new URL("../src/server/street-routes.json", import.meta.url),
  `${JSON.stringify(routes, null, 2)}\n`,
);
