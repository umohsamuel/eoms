import type { Place, Provider, RequestStatus, ServiceRequest } from "@/lib/contracts";
import { createRandom } from "./random";

const SEED = 20260;
const MINUTE = 60_000;

const PLACES: Place[] = [
  { label: "King's Cross Station", lat: 51.5308, lng: -0.1238 },
  { label: "Camden Market", lat: 51.5414, lng: -0.1466 },
  { label: "Paddington Station", lat: 51.5154, lng: -0.1755 },
  { label: "Victoria Station", lat: 51.4952, lng: -0.1441 },
  { label: "London Bridge", lat: 51.5055, lng: -0.0865 },
  { label: "Shoreditch High Street", lat: 51.5233, lng: -0.0757 },
  { label: "Canary Wharf", lat: 51.5049, lng: -0.0195 },
  { label: "Clapham Junction", lat: 51.4643, lng: -0.1704 },
  { label: "Brixton Village", lat: 51.4625, lng: -0.1122 },
  { label: "Greenwich Market", lat: 51.4816, lng: -0.0091 },
  { label: "Notting Hill Gate", lat: 51.5091, lng: -0.1964 },
  { label: "Angel Islington", lat: 51.5322, lng: -0.1058 },
  { label: "Elephant & Castle", lat: 51.4946, lng: -0.1005 },
  { label: "Hackney Central", lat: 51.547, lng: -0.0562 },
  { label: "Battersea Park", lat: 51.4791, lng: -0.1571 },
  { label: "Holborn", lat: 51.5174, lng: -0.1201 },
];

const CUSTOMERS = [
  "Amelia Hart", "Tobias Finch", "Priya Raman", "Oluwaseun Bello", "Greta Lindqvist",
  "Marcus Webb", "Yuki Tanabe", "Sofia Marchetti", "Declan Rourke", "Hana Kowalska",
  "Ibrahim Saleh", "Chloe Beaumont", "Rafael Ortega", "Ngozi Eze", "Elliot Price",
  "Leila Haddad", "Jonas Weber", "Maya Srinivasan", "Callum Reid", "Beatriz Sousa",
];

const SERVICES = ["Parcel courier", "Furniture move", "Medical delivery", "Document run"];

const PROVIDERS: Array<Pick<Provider, "id" | "name" | "vehicle">> = [
  { id: "PRV-01", name: "Nadia Osei", vehicle: "Van" },
  { id: "PRV-02", name: "Ben Carver", vehicle: "Cargo bike" },
  { id: "PRV-03", name: "Mei Lin Zhou", vehicle: "Van" },
  { id: "PRV-04", name: "Samir Qureshi", vehicle: "Motorbike" },
  { id: "PRV-05", name: "Isla Drummond", vehicle: "Van" },
  { id: "PRV-06", name: "Kofi Mensah", vehicle: "Motorbike" },
  { id: "PRV-07", name: "Elena Petrova", vehicle: "Cargo bike" },
  { id: "PRV-08", name: "Tom Ashworth", vehicle: "Van" },
];

/**
 * 36 requests, oldest first: 12 completed (c), 7 cancelled (x), 5 accepted (a), 12 pending (p).
 * A quiet stretch whose requests are all settled, then a rush that is still being worked through.
 */
const STATUS_SEQUENCE = "ccxcccxccxccxcxccxx" + "apaapapappppppppp";
const STATUS_CODES: Record<string, RequestStatus> = {
  c: "completed",
  x: "cancelled",
  a: "accepted",
  p: "pending",
};
const QUIET_REQUESTS = 19;
const OLDEST_MINUTES = 116;
const RUSH_MINUTES = 31;

export function requestId(index: number): string {
  return `REQ-${1001 + index}`;
}

export function pickRoute(random: () => number): { pickup: Place; destination: Place } {
  const from = Math.floor(random() * PLACES.length);
  const offset = 1 + Math.floor(random() * (PLACES.length - 1));
  return { pickup: { ...PLACES[from] }, destination: { ...PLACES[(from + offset) % PLACES.length] } };
}

export function pickCustomer(random: () => number): { customer: string; service: string } {
  return {
    customer: CUSTOMERS[Math.floor(random() * CUSTOMERS.length)],
    service: SERVICES[Math.floor(random() * SERVICES.length)],
  };
}

/** Builds the starting data. Everything but the wall-clock base is deterministic. */
export function createSeed(now: number): { requests: ServiceRequest[]; providers: Provider[] } {
  const random = createRandom(SEED);
  const iso = (time: number) => new Date(time).toISOString();

  const statuses = [...STATUS_SEQUENCE].map((code) => STATUS_CODES[code]);

  // Uneven gaps between arrivals, scaled to fill the quiet stretch and then the rush.
  const ages = [
    ...spreadOver(random, QUIET_REQUESTS, OLDEST_MINUTES, RUSH_MINUTES + 5),
    ...spreadOver(random, statuses.length - QUIET_REQUESTS, RUSH_MINUTES, 0),
  ];

  let nextBusyProvider = 0;
  const requests = statuses.map<ServiceRequest>((status, index) => {
    const createdAt = now - ages[index] * MINUTE;
    const wait = (2 + random() * 9) * MINUTE;
    const travel = (9 + random() * 15) * MINUTE;
    const acceptedAt =
      status === "accepted" || status === "completed" ? createdAt + wait : null;
    const closedAt =
      status === "completed"
        ? createdAt + wait + travel
        : status === "cancelled"
          ? createdAt + wait
          : null;
    const provider =
      status === "accepted"
        ? PROVIDERS[nextBusyProvider++]
        : status === "completed"
          ? PROVIDERS[Math.floor(random() * PROVIDERS.length)]
          : null;
    return {
      id: requestId(index),
      customer: CUSTOMERS[index % CUSTOMERS.length],
      service: SERVICES[Math.floor(random() * SERVICES.length)],
      status,
      provider: provider ? { id: provider.id, name: provider.name } : null,
      ...pickRoute(random),
      createdAt: iso(createdAt),
      acceptedAt: acceptedAt ? iso(acceptedAt) : null,
      closedAt: closedAt ? iso(closedAt) : null,
      updatedAt: iso(closedAt ?? acceptedAt ?? createdAt),
      version: 0,
    };
  });

  const providers = PROVIDERS.map<Provider>((provider, index) => {
    const active = requests.find(
      (request) => request.status === "accepted" && request.provider?.id === provider.id,
    );
    const offline = index === PROVIDERS.length - 1;
    const base = PLACES[(index * 2 + 1) % PLACES.length];
    return {
      ...provider,
      status: offline ? "offline" : active ? "busy" : "available",
      position: {
        lat: round(base.lat + (random() - 0.5) * 0.01),
        lng: round(base.lng + (random() - 0.5) * 0.01),
      },
      lastLocationAt: iso(offline ? now - 42 * MINUTE : now),
      activeRequestId: active?.id ?? null,
      version: 0,
    };
  });

  return { requests, providers };
}

/** Ages in minutes for `count` arrivals between two moments, the first at `from`. */
function spreadOver(random: () => number, count: number, from: number, to: number): number[] {
  const gaps = Array.from({ length: count }, () => 1 + random() * 3);
  const total = gaps.reduce((sum, gap) => sum + gap, 0);
  let age = from;
  return gaps.map((gap) => {
    const current = age;
    age -= (gap / total) * (from - to);
    return current;
  });
}

export function round(value: number): number {
  return Math.round(value * 1e5) / 1e5;
}
