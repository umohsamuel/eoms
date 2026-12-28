"use client";

import clsx from "clsx";
import { MapMarker } from "@/components/brand/dot-map";
import { CourierPin } from "@/components/domain/courier-pin";
import { useIsStale } from "@/hooks/use-now";
import type { Provider } from "@/types/providers";

const REPORT_SECONDS = 2;

type Props = { provider: Provider; selected: boolean; onSelect: () => void };

export function ProviderMarker({ provider, selected, onSelect }: Props) {
  const { name, status, position, lastLocationAt } = provider;
  const stale = useIsStale(lastLocationAt) && status !== "offline";
  return (
    <MapMarker
      position={position}
      glide={REPORT_SECONDS}
      trail
      className={clsx(selected ? "z-20" : "hover:z-10", status !== "offline" && !selected && "z-1")}
    >
      <button
        type="button"
        data-testid="provider-marker"
        aria-pressed={selected}
        aria-label={`${name}, ${status}${stale ? ", location out of date" : ""}`}
        onClick={onSelect}
        className="marker-button"
      >
        <CourierPin name={name} status={status} stale={stale} selected={selected} />
        <span aria-hidden className="marker-name">
          {name}
        </span>
      </button>
    </MapMarker>
  );
}
