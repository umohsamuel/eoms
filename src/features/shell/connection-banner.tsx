"use client";

import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { useConnectionControls, useConnectionStatus } from "@/realtime/use-connection";

const MESSAGES = {
  paused: {
    text: "Live updates are paused. Statuses and locations may be out of date.",
    action: "Resume updates",
  },
  reconnecting: {
    text: "Connection lost. Statuses and locations may be out of date until it returns.",
    action: "Reconnect now",
  },
};

export function ConnectionBanner() {
  const status = useConnectionStatus();
  const { resume } = useConnectionControls();
  if (status !== "reconnecting" && status !== "paused") return null;
  const { text, action } = MESSAGES[status];
  return (
    <Notice
      tone="attention"
      className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-2.5 pr-2.5"
    >
      <p>{text}</p>
      <Button variant="secondary" onClick={resume}>
        {action}
      </Button>
    </Notice>
  );
}
