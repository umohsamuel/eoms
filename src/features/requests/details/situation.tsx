"use client";

import { SECOND } from "@/constants/time";
import { useNow } from "@/hooks/use-now";
import { formatDuration } from "@/lib/format";
import type { ServiceRequest } from "@/types/requests";

/** The state of a request in one sentence. */
export function Situation({ request }: { request: ServiceRequest }) {
  const now = useNow(5 * SECOND);
  return (
    <p className="wide mt-2 max-w-2xl text-[clamp(1.375rem,2.4vw,2rem)] leading-tight font-semibold tracking-tight text-balance">
      {describe(request, now)}
    </p>
  );
}

function describe(request: ServiceRequest, now: number): string {
  const { customer, provider, status } = request;
  const created = Date.parse(request.createdAt);
  const accepted = Date.parse(request.acceptedAt ?? request.updatedAt);
  const closed = Date.parse(request.closedAt ?? request.updatedAt);
  const courier = provider?.name ?? "A provider";
  switch (status) {
    case "pending":
      return `${customer} has been waiting ${formatDuration(now - created)} for a provider.`;
    case "accepted":
      return `${courier} has been on it for ${formatDuration(now - accepted)}.`;
    case "completed":
      return `${courier} finished in ${formatDuration(closed - accepted)}.`;
    case "cancelled":
      return `${customer} waited ${formatDuration(closed - created)} before this was cancelled.`;
  }
}
