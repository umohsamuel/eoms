"use client";

import { SECOND } from "@/constants/time";
import { useNow } from "@/hooks/use-now";
import { formatAge } from "@/lib/format";
import type { ConnectionStatus } from "@/realtime/live-connection";
import { useConnectionStatus, useLastChangeAt } from "@/realtime/use-connection";
import { ConnectionLabel } from "./connection-label";

const MEANINGS: Record<ConnectionStatus, string> = {
  connecting: "Connecting to the server.",
  live: "This screen updates by itself.",
  reconnecting: "The connection dropped. Trying again.",
  paused: "This screen stands still until you resume.",
};

/** Says whether what is on screen is current, and when it last changed. */
export function LivePanel() {
  const status = useConnectionStatus();
  const lastChangeAt = useLastChangeAt();
  const now = useNow(5 * SECOND);
  return (
    <div className="live-panel">
      <ConnectionLabel />
      <p className="rail-label live-meaning">
        {MEANINGS[status]}
        <br />
        {lastChangeAt === null
          ? "No changes yet."
          : `Last change ${formatAge(Math.max(0, now - lastChangeAt))}.`}
      </p>
    </div>
  );
}
