"use client";

import clsx from "clsx";
import type { ConnectionStatus } from "@/realtime/live-connection";
import { useConnectionStatus } from "@/realtime/use-connection";

const LABELS: Record<ConnectionStatus, string> = {
  connecting: "Connecting",
  live: "Live",
  reconnecting: "Reconnecting",
  paused: "Updates paused",
};

export function ConnectionLabel() {
  const status = useConnectionStatus();
  return (
    <p role="status" className="flex items-center gap-2.5 font-semibold whitespace-nowrap">
      <span
        aria-hidden
        className={clsx(
          "size-2.5 shrink-0 rounded-full",
          status === "live" ? "breathe bg-progress" : "bg-attention",
        )}
      />
      <span className="sr-only">Live updates: </span>
      {LABELS[status]}
    </p>
  );
}
