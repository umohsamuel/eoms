"use client";

import clsx from "clsx";
import { Maximize, Minus, Plus } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { useMap } from "./map-engine";

/** Belongs inside a `StreetMap`. */
export function MapControls({ className }: { className?: string }) {
  const map = useMap();
  const controls = [
    { label: "Zoom in", icon: Plus, run: map?.zoomIn },
    { label: "Zoom out", icon: Minus, run: map?.zoomOut },
    { label: "Recentre", icon: Maximize, run: map?.recentre },
  ];
  return (
    <div className={clsx("map-bar", className)}>
      {controls.map(({ label, icon: Icon, run }) => (
        <IconButton key={label} label={label} onClick={run} disabled={!run}>
          <Icon aria-hidden className="size-4.5" />
        </IconButton>
      ))}
    </div>
  );
}
