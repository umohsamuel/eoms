"use client";

import type { CSSProperties } from "react";
import { CourierPin } from "@/components/domain/courier-pin";
import { LastSeen } from "@/components/domain/last-seen";
import { RequestLink } from "@/components/domain/request-link";
import { ProviderStatusBadge } from "@/components/domain/status";
import { useIsStale } from "@/hooks/use-now";
import { activityOf } from "@/lib/activity";
import { formatCoordinates } from "@/lib/format";
import type { Provider } from "@/types/providers";
import type { ServiceRequest } from "@/types/requests";

type Props = {
  provider: Provider;
  job: ServiceRequest | undefined;
  selected: boolean;
  index: number;
  onSelect: () => void;
};

export function ProviderRow({ provider, job, selected, index, onSelect }: Props) {
  const { id, name, status, position, lastLocationAt, activeRequestId } = provider;
  return (
    <li
      data-testid={`provider-${id}`}
      data-selected={selected || undefined}
      className="provider-row rise"
      style={{ "--i": index } as CSSProperties}
    >
      <CourierPin
        name={name}
        status={status}
        stale={useIsStale(lastLocationAt)}
        className="mt-0.5"
      />
      <div className="min-w-0">
        <div className="flex items-baseline justify-between gap-3">
          <button
            type="button"
            aria-pressed={selected}
            onClick={onSelect}
            className="truncate text-left font-semibold after:absolute after:inset-0 after:rounded-inner"
          >
            {name}
          </button>
          <span className="text-sm">
            <ProviderStatusBadge status={status} />
          </span>
        </div>
        <p className="text-sm first-letter:uppercase">{activityOf(provider)}</p>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
          <LastSeen at={lastLocationAt} />
          {activeRequestId && (
            <RequestLink id={activeRequestId} className="relative z-10 underline" />
          )}
        </div>
        {selected && (
          <div className="rise mt-2 border-t border-current/20 pt-2 text-sm">
            {job && (
              <p>
                {job.service} for {job.customer}, {job.pickup.label} to {job.destination.label}
              </p>
            )}
            <p data-testid="coordinates" className="text-soft tabular-nums">
              {formatCoordinates(position)}
            </p>
          </div>
        )}
      </div>
    </li>
  );
}
