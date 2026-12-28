"use client";

import { useState } from "react";
import { DotMap } from "@/components/dots/dot-map";
import type { MapScene } from "@/lib/map/scene";
import { gsap, motionAllowed, useGSAP } from "@/lib/motion";

/** Pixels the map wanders to either side, and how long one crossing takes. */
const DRIFT = 110;
const DRIFT_SECONDS = 28;
const SUBJECT = [
  { lat: 51.532, lng: -0.165 },
  { lat: 51.472, lng: -0.005 },
];

/** The Thames running through a wall of dots that swell around the pointer. */
export function LoginWall() {
  const [scene, setScene] = useState<MapScene | null>(null);

  useGSAP(
    () => {
      if (!scene || !motionAllowed()) return;
      const position = { x: DRIFT };
      gsap.to(position, {
        x: -DRIFT,
        duration: DRIFT_SECONDS,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
        onUpdate: () => scene.drift(position.x),
      });
    },
    { dependencies: [scene] },
  );

  return (
    <div
      className="absolute inset-0"
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse") return;
        const box = event.currentTarget.getBoundingClientRect();
        scene?.point({ x: event.clientX - box.left, y: event.clientY - box.top });
      }}
      onPointerLeave={() => scene?.point(null)}
    >
      <DotMap className="absolute inset-0" pitch={13} subject={SUBJECT} onScene={setScene} />
    </div>
  );
}
