import { MINUTE } from "@/constants/time";
import { pathLength } from "@/lib/path";
import type { Place } from "@/types/geo";
import type { Provider } from "@/types/providers";
import type { RequestStatus, ServiceRequest } from "@/types/requests";
import { PLACES } from "./places";
import { createRandom } from "./random";
import { driveOn, streetRoute } from "./street-routes";
import { SEED_ADMIN_NAME } from "./users";

const SEED = 20260;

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

export function createSeed(now: number): { requests: ServiceRequest[]; providers: Provider[] } {
  const random = createRandom(SEED);
  const iso = (time: number) => new Date(time).toISOString();

  const statuses = [...STATUS_SEQUENCE].map((code) => STATUS_CODES[code]);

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
      cancelledBy: status === "cancelled" ? SEED_ADMIN_NAME : null,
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
      ...(active ? underWay(active, base, random()) : waitingAt(base)),
      status: offline ? "offline" : active ? "busy" : "available",
      lastLocationAt: iso(offline ? now - 42 * MINUTE : now),
      activeRequestId: active?.id ?? null,
      version: 0,
    };
  });

  return { requests, providers };
}

type Whereabouts = Pick<Provider, "position" | "trail" | "leg" | "stage">;

function waitingAt(place: Place): Whereabouts {
  const position = { lat: place.lat, lng: place.lng };
  return { position, trail: [position], leg: { from: place, to: place, driven: 0 }, stage: null };
}

/** Somewhere on the first two thirds of the way to the pickup, or of the way from there. */
function underWay(
  { pickup, destination }: ServiceRequest,
  base: Place,
  chance: number,
): Whereabouts {
  const stage = chance < 0.5 ? "to_pickup" : "to_destination";
  const [from, to] = stage === "to_pickup" ? [base, pickup] : [pickup, destination];
  const share = ((chance * 2) % 1) * (2 / 3);
  const meters = pathLength(streetRoute(from, to)) * share;
  const { position, leg } = driveOn({ from, to, driven: 0 }, meters);
  return { position, trail: [position], leg, stage };
}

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
