"use client";

import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useConnectionControls,
  useConnectionStatus,
  useFeedCounts,
} from "@/realtime/use-connection";

export function PauseButton() {
  const paused = useConnectionStatus() === "paused";
  const { pause, resume } = useConnectionControls();
  const Icon = paused ? Play : Pause;
  return (
    <Button variant="quiet" onClick={paused ? resume : pause} className="map-bar min-h-[3.25rem] px-4">
      <Icon aria-hidden className="size-4" />
      <span>
        {paused ? "Resume" : "Pause"}
        <span className="max-sm:sr-only"> updates</span>
      </span>
    </Button>
  );
}

export function FeedCounters() {
  const { applied, duplicate, outdated } = useFeedCounts();
  return (
    <p
      data-testid="feed-counters"
      className="mt-auto border-t border-line px-4 py-4 text-sm text-soft tabular-nums"
    >
      {applied} updates applied since this page opened. Ignored {duplicate} duplicate and {outdated}{" "}
      out-of-date.
    </p>
  );
}
