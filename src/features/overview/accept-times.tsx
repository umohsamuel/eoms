import { useMemo } from "react";
import { BarList } from "@/components/charts/bar-list";
import { Panel } from "@/components/ui/panel";
import type { Life } from "@/lib/request-life";
import { waitByService } from "./insights";

export function AcceptTimes({ lives }: { lives: Life[] }) {
  const waits = useMemo(() => waitByService(lives), [lives]);
  return (
    <Panel
      title="Time to accept"
      note={
        waits.length > 0
          ? "The usual wait before a courier takes the job."
          : "Nothing has been accepted yet."
      }
    >
      <BarList
        color="var(--settled)"
        bars={waits.map(({ service, minutes }) => ({
          key: service,
          label: service,
          value: minutes,
          text: `${minutes.toFixed(1)} min`,
        }))}
      />
    </Panel>
  );
}
