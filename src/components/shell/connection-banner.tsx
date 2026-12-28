"use client";

import { useConnection } from "@/components/realtime-provider";
import { Button } from "@/components/ui/button";

/** Explains what the reader is looking at whenever the screen is not live. */
export function ConnectionBanner() {
  const { status, resume } = useConnection();
  if (status !== "reconnecting" && status !== "paused") return null;
  return (
    <div className="rise block-tangerine mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-inner py-2.5 pr-2.5 pl-5">
      <p className="font-medium">
        {status === "paused"
          ? "Live updates are paused. Statuses and locations may be out of date."
          : "Connection lost. Statuses and locations may be out of date until it returns."}
      </p>
      <Button variant="secondary" onClick={resume}>
        {status === "paused" ? "Resume updates" : "Reconnect now"}
      </Button>
    </div>
  );
}
