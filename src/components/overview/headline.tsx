"use client";

import { Words } from "@/components/ui/words";
import { useNow } from "@/hooks/use-now";
import { formatDuration, plural } from "@/lib/format";
import { waitingLongest, type Life } from "@/lib/insights";

/** The one thing to know right now, in a sentence. */
export function Headline({ lives }: { lives: Life[] }) {
  const now = useNow(10_000);
  const waiting = waitingLongest(lives);
  const [longest] = waiting;
  const lead = longest
    ? `${plural(waiting.length, "person is", "people are")} waiting.`
    : "Nobody is waiting.";
  const detail = longest
    ? `${longest.item.customer} has waited ${formatDuration(now - longest.created)}.`
    : "Every request has a courier.";

  return (
    <h1 className="display text-[clamp(2.125rem,4.6vw,4.5rem)]">
      <span className="sr-only">Overview: </span>
      <Words text={lead} />
      <span className="text-soft">
        <Words text={detail} from={4} />
      </span>
    </h1>
  );
}
