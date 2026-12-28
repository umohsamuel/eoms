import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { TimeTrack } from "@/components/charts/time-track";
import { Panel } from "@/components/ui/panel";
import { requestRoute, requestsRoute } from "@/constants/routes";
import { MINUTE } from "@/constants/time";
import type { Life } from "@/lib/request-life";
import { waitByService, waitingLongest } from "./insights";
import { WaitRow } from "./wait-row";

const SHOWN = 5;

/** Who to help first, and who has waited longer than people usually do for that service. */
export function WaitingList({ lives, now }: { lives: Life[]; now: number }) {
  const waiting = waitingLongest(lives);
  const usual = useMemo(
    () => new Map(waitByService(lives).map(({ service, usual }) => [service, Math.round(usual)])),
    [lives],
  );
  const rows = waiting.slice(0, SHOWN).map(({ item, created }) => ({
    item,
    minutes: Math.max(0, Math.floor((now - created) / MINUTE)),
    usual: usual.get(item.service),
  }));
  const top = Math.max(1, ...rows.flatMap(({ minutes, usual = 0 }) => [minutes, usual])) * 1.05;

  return (
    <Panel
      title="Waiting longest"
      note={
        waiting.length > 0
          ? "Who needs a provider first. The mark is the usual wait."
          : "Nobody is waiting. New requests appear here as they come in."
      }
      aside={
        waiting.length > SHOWN && (
          <Link
            href={requestsRoute({ status: "pending", sort: "createdAt", order: "asc" })}
            className="link font-semibold"
          >
            See all {waiting.length}
          </Link>
        )
      }
    >
      <ol className="wait-list">
        {rows.map(({ item, minutes, usual }) => (
          <WaitRow
            key={item.id}
            minutes={minutes}
            title={item.customer}
            detail={usual === undefined ? item.service : `${item.service}, usually ${usual} min`}
            href={requestRoute(item.id)}
            warning={
              usual !== undefined &&
              minutes > usual && (
                <span className="flex items-center gap-1 text-sm font-semibold whitespace-nowrap">
                  <TriangleAlert aria-hidden className="size-4 text-attention" />
                  {minutes - usual} min late
                </span>
              )
            }
            track={
              <TimeTrack color="var(--attention)" from={0} to={minutes} mark={usual} split top={top} />
            }
          />
        ))}
      </ol>
    </Panel>
  );
}
