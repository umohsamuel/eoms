import type { CSSProperties } from "react";
import { LastSeen } from "@/components/domain/last-seen";
import { RequestLink } from "@/components/domain/request-link";
import { ProviderStatusBadge } from "@/components/domain/status";
import { plural } from "@/lib/format";
import type { ProviderRecord } from "@/lib/insights";
import type { Provider } from "@/types/providers";

type Props = { provider: Provider; record: ProviderRecord; index: number };

export function RosterRow({ provider, record, index }: Props) {
  const { id, name, vehicle, status, activeRequestId, lastLocationAt } = provider;
  return (
    <li className="roster-row rise" style={{ "--i": index } as CSSProperties}>
      <div data-provider={id} className="roster-name">
        <h2 className="display text-[clamp(1.75rem,3.4vw,3rem)]">
          <span>{name}</span>
        </h2>
        <p className="mt-1.5 text-soft">{vehicle}</p>
      </div>
      <div>
        <ProviderStatusBadge status={status} />
        <p className="mt-1 text-soft">
          {activeRequestId ? (
            <RequestLink id={activeRequestId} className="text-ink underline" />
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
