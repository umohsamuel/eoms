import Link from "next/link";
import type { CSSProperties } from "react";
import { LastSeen } from "@/components/domain/last-seen";
import { RequestLink } from "@/components/domain/request-link";
import { ProviderStatusBadge } from "@/components/domain/status";
import { liveProviderRoute } from "@/constants/routes";
import { plural } from "@/lib/format";
import type { Provider } from "@/types/providers";
import type { ProviderRecord } from "./provider-records";

type Props = { provider: Provider; record: ProviderRecord; index: number };

export function RosterRow({ provider, record, index }: Props) {
  const { id, name, vehicle, status, activeRequestId, lastLocationAt } = provider;
  return (
    <li className="roster-row rise" style={{ "--i": index } as CSSProperties}>
      <div data-provider={id} className="roster-name">
        <h2 className="display text-lead">
          <span>{name}</span>
        </h2>
        <p className="mt-1 text-soft">
          {vehicle},{" "}
          <Link
            href={liveProviderRoute(id)}
            prefetch={false}
            aria-label={`Show on map: ${name}`}
            className="link text-ink after:absolute after:inset-0 after:rounded-inner"
          >
            show on map
          </Link>
        </p>
      </div>
      <div>
        <ProviderStatusBadge status={status} />
        <p className="mt-1 text-soft">
          {activeRequestId ? (
            <RequestLink id={activeRequestId} className="relative z-10 text-ink" />
          ) : (
            "No job"
          )}
        </p>
      </div>
      <div>
        {record.completed === 0 ? (
          <p className="font-medium">Nothing completed yet</p>
        ) : (
          <>
            <p className="font-medium">{plural(record.completed, "job")} completed</p>
            <p className="mt-1 text-soft">{Math.round(record.medianMinutes)} min each</p>
          </>
        )}
      </div>
      <LastSeen at={lastLocationAt} className="min-[70rem]:text-right" />
    </li>
  );
}
