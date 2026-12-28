"use client";

import { CourierMarker } from "@/components/domain/courier-marker";
import { CourierPin } from "@/components/domain/courier-pin";
import { useIsStale } from "@/hooks/use-now";
import { activityOf } from "@/lib/activity";
import type { Provider } from "@/types/providers";

type Props = { provider: Provider; crew: Provider[]; selected: boolean; onSelect: () => void };

export function ProviderMarker({ provider, crew, selected, onSelect }: Props) {
  const { name, status, lastLocationAt } = provider;
  const stale = useIsStale(lastLocationAt) && status !== "offline";
  return (
    <CourierMarker provider={provider} crew={crew}>
      <button
        type="button"
        data-testid="provider-marker"
        aria-pressed={selected}
        aria-label={`${name}, ${activityOf(provider)}${stale ? ", location out of date" : ""}`}
        onClick={onSelect}
        className="marker-button"
      >
        <CourierPin name={name} status={status} stale={stale} selected={selected} />
        <span aria-hidden className="marker-name">
          {name}
        </span>
      </button>
    </CourierMarker>
  );
}
