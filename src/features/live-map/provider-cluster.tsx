"use client";

import { CourierMarker } from "@/components/domain/courier-marker";
import { useAnyStale } from "@/hooks/use-now";
import type { Provider } from "@/types/providers";

type Props = { members: Provider[]; crew: Provider[]; onOpen: () => void };

/** Stands for providers whose markers would overlap, and moves with the first of them. */
export function ProviderCluster({ members, crew, onOpen }: Props) {
  const stale = useAnyStale(
    members.filter(({ status }) => status !== "offline").map((member) => member.lastLocationAt),
  );
  const names = members.map(({ name }) => name).join(", ");
  return (
    <CourierMarker provider={members[0]} crew={crew}>
      <button
        type="button"
        data-testid="provider-cluster"
        data-count={members.length}
        data-stale={stale || undefined}
        title={names}
        aria-label={`Show ${members.length} providers: ${names}${stale ? ". A location is out of date" : ""}`}
        onClick={onOpen}
        className="cluster-pin"
      >
        {members.length}
      </button>
    </CourierMarker>
  );
}
