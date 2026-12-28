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
    <Button
      variant="quiet"
      onClick={paused ? resume : pause}
      className="min-h-[3.25rem] bg-well px-5"
    >
      <Icon aria-hidden className="size-4" />
      {paused ? "Resume updates" : "Pause updates"}
    </Button>
  );
}

export function FeedCounters() {
  const { applied, duplicate, outdated } = useFeedCounts();
  return (
    <p
      data-testid="feed-counters"
      className="mt-auto border-t border-line px-5 py-4 text-sm text-soft tabular-nums"
    >
      {applied} updates applied since this page opened. Ignored {duplicate} duplicate and {outdated}{" "}
      out-of-date.
    </p>
  );
}
