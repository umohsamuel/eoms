import clsx from "clsx";
import { Maximize, Minus, Plus } from "lucide-react";
import type { MapScene } from "@/lib/map/scene";

const STEP = 1.6;

export function MapControls({ scene, className }: { scene: MapScene | null; className?: string }) {
  const controls = [
    { label: "Zoom in", icon: Plus, run: () => scene?.zoom(STEP, undefined, undefined, 0.35) },
    { label: "Zoom out", icon: Minus, run: () => scene?.zoom(1 / STEP, undefined, undefined, 0.35) },
    { label: "Recentre", icon: Maximize, run: () => scene?.recentre() },
  ];
  return (
    <div className={clsx("flex rounded-full bg-well p-1", className)}>
      {controls.map(({ label, icon: Icon, run }) => (
        <button key={label} type="button" aria-label={label} title={label} onClick={run} className="icon-button">
          <Icon aria-hidden className="size-4.5" />
        </button>
      ))}
    </div>
  );
}
