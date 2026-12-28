import { useMemo } from "react";
import { TimeTrack } from "@/components/charts/time-track";
import { Panel } from "@/components/ui/panel";
import { HOUR } from "@/constants/time";
import type { Life } from "@/lib/request-life";
import { usualWait, waitByService } from "./insights";
import { WaitRow } from "./wait-row";

/** How long a provider takes to accept, for each service. */
export function AcceptTimes({ lives, now }: { lives: Life[]; now: number }) {
  const waits = useMemo(() => waitByService(lives), [lives]);
  const top = Math.max(1, ...waits.map(({ high }) => high)) * 1.05;
  return (
    <Panel title="Time to accept" note={compare(usualWait(lives, now), usualWait(lives, now - HOUR))}>
      <ol className="wait-list">
        {waits.map(({ service, usual, low, high }) => (
          <WaitRow
            key={service}
            minutes={Math.round(usual)}
            title={service}
            detail={`Half of them take ${Math.round(low)} to ${Math.round(high)} min`}
            track={
              <TimeTrack color="var(--settled)" from={low} to={high} mark={usual} top={top} />
            }
          />
        ))}
      </ol>
    </Panel>
  );
}

function compare(usual: number | null, before: number | null): string {
  if (usual === null) return "Nothing has been accepted yet.";
  const now = `The mark is the usual wait. Overall ${Math.round(usual)} min`;
  if (before === null) return `${now}.`;
  const change = Math.round(usual) - Math.round(before);
  if (change === 0) return `${now}, the same as an hour ago.`;
  return `${now}, ${Math.abs(change)} min ${change < 0 ? "faster" : "slower"} than an hour ago.`;
}
