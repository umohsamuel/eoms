"use client";

import { useEffect, useRef } from "react";
import { DotMap } from "./dot-map/dot-map";

/** London as dots. The map drifts slowly, and the dots swell under the pointer. */
export function LoginWall() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    const map = new DotMap(context);
    return () => map.destroy();
  }, []);

  return <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />;
}
