import "server-only";
import { REQUEST_STATUS_LABELS } from "@/constants/requests";
import { toCsv } from "@/lib/csv";
import type { ServiceRequest } from "@/types/requests";

const COLUMNS: [title: string, read: (request: ServiceRequest) => string | number | null][] = [
  ["Request ID", (request) => request.id],
  ["Customer", (request) => request.customer],
  ["Service", (request) => request.service],
  ["Status", (request) => REQUEST_STATUS_LABELS[request.status]],
  ["Provider", (request) => request.provider?.name ?? null],
  ["Pickup", (request) => request.pickup.label],
  ["Pickup latitude", (request) => request.pickup.lat],
  ["Pickup longitude", (request) => request.pickup.lng],
  ["Destination", (request) => request.destination.label],
  ["Destination latitude", (request) => request.destination.lat],
  ["Destination longitude", (request) => request.destination.lng],
  ["Created", (request) => request.createdAt],
  ["Accepted", (request) => request.acceptedAt],
  ["Closed", (request) => request.closedAt],
  ["Cancelled by", (request) => request.cancelledBy],
  ["Last updated", (request) => request.updatedAt],
];

export const requestsToCsv = (requests: ServiceRequest[]): string =>
  toCsv([
    COLUMNS.map(([title]) => title),
    ...requests.map((request) => COLUMNS.map(([, read]) => read(request))),
  ]);
