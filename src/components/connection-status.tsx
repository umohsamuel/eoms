"use client";

import clsx from "clsx";
import { useConnection } from "@/components/realtime-provider";
import type { ConnectionStatus } from "@/lib/realtime/live-connection";

const LABELS: Record<ConnectionStatus, string> = {
  connecting: "Connecting",
  live: "Live",
  reconnecting: "Reconnecting",
  paused: "Updates paused",
};

export function ConnectionIndicator() {
  const { status } = useConnection();
  return (
    <p role="status" className="flex items-center gap-2 text-sm text-muted">
      <span
        aria-hidden
        className={clsx(
          "size-2.5 rounded-full",
          status === "live" ? "bg-completed" : "border-2 border-pending",
        )}
      />
      <span className="sr-only">Live updates: </span>
      {LABELS[status]}
    </p>
  );
}

/** Explains what the reader is looking at whenever the screen is not live. */
export function ConnectionBanner() {
  const { status, resume } = useConnection();
  if (status !== "reconnecting" && status !== "paused") return null;
  return (
    <div className="bg-pending-soft text-pending">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-sm sm:px-6">
        <p>
          {status === "paused"
            ? "Live updates are paused. Statuses and locations may be out of date."
            : "Connection lost. Statuses and locations may be out of date until it returns."}
        </p>
        <button type="button" onClick={resume} className="min-h-8 font-medium underline">
          {status === "paused" ? "Resume updates" : "Reconnect now"}
        </button>
      </div>
    </div>
  );
}
