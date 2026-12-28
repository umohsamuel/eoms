"use client";

import type { PointerEvent, ReactNode } from "react";

/** Discs inside turn over as the pointer passes, as if brushed by hand. */
export function Brushable({ children }: { children: ReactNode }) {
  return <div onPointerOver={flip}>{children}</div>;
}

function flip({ target }: PointerEvent): void {
  if (!(target instanceof SVGCircleElement)) return;
  target.style.setProperty("--i", "0");
  target.dataset.on = String(target.dataset.on !== "true");
}
