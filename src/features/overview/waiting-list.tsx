import Link from "next/link";
import { BarList } from "@/components/charts/bar-list";
import { Panel } from "@/components/ui/panel";
import { requestRoute, requestsRoute } from "@/constants/routes";
import { MINUTE } from "@/constants/time";
import type { Life } from "@/lib/request-life";
import { waitingLongest } from "./insights";

const SHOWN = 7;

export function WaitingList({ lives, now }: { lives: Life[]; now: number }) {
  const waiting = waitingLongest(lives);

  return (
    <Panel
      title="Waiting longest"
      note={
        waiting.length > 0
          ? "People without a courier, and for how long."
          : "Nobody is waiting. New requests appear here as they come in."
      }
      aside={
        waiting.length > SHOWN && (
          <Link
            href={requestsRoute({ status: "pending", sort: "createdAt", order: "asc" })}
            className="font-semibold underline underline-offset-4"
          >
            See all {waiting.length}
          </Link>
        )
      }
    >
      <BarList
        color="var(--attention)"
        bars={waiting.slice(0, SHOWN).map(({ item, created }) => {
          const minutes = Math.max(0, Math.floor((now - created) / MINUTE));
          return {
            key: item.id,
            label: item.customer,
            detail: item.service,
            value: minutes,
            text: `${minutes} min`,
            href: requestRoute(item.id),
          };
        })}
      />
    </Panel>
  );
}
