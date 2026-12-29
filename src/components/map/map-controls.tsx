"use client";

import clsx from "clsx";
import { Maximize, Minimize, Minus, Plus, RotateCcw } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { useMap } from "./map-engine";
import { useMapFullScreen } from "./use-full-screen";

/** Belongs inside a `StreetMap`. */
export function MapControls({ className }: { className?: string }) {
  const map = useMap();
  const fullScreen = useMapFullScreen();
  const controls = [
    { label: "Zoom in", icon: Plus, run: map?.zoomIn },
    { label: "Zoom out", icon: Minus, run: map?.zoomOut },
    { label: "Recentre", icon: RotateCcw, run: map?.recentre },
    {
      label: fullScreen.on ? "Leave full screen" : "Full screen",
      icon: fullScreen.on ? Minimize : Maximize,
      run: map && fullScreen.toggle,
    },
  ];
  return (
    <div className={clsx("map-bar", className)}>
      {controls.map(({ label, icon: Icon, run }, index) => (
        <IconButton key={index} label={label} onClick={run ?? undefined} disabled={!run}>
          <Icon aria-hidden className="size-4.5" />
        </IconButton>
      ))}
    </div>
  );
}
