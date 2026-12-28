"use client";

import clsx from "clsx";
import { useEffect, useRef, type ReactNode } from "react";
import type { RequestStatus } from "@/lib/contracts";
import { dotReveal } from "@/lib/dot-reveal";
import { gsap, motionAllowed } from "@/lib/motion";

const PITCH = 22;

/**
 * A block in the colour of a request's status. When the status changes, or
 * first becomes known, the old colour opens dot by dot onto the new one.
 */
export function StatusHero({
  status = "loading",
  children,
}: {
  status?: RequestStatus | "loading";
  children: ReactNode;
}) {
  const block = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const previous = useRef<string | null>(null);

  useEffect(() => {
    if (!block.current || !canvas.current) return;
    const color = getComputedStyle(block.current).backgroundColor;
    const old = previous.current;
    previous.current = color;
    if (!old || old === color || !motionAllowed()) return;

    const { offsetWidth: width, offsetHeight: height } = block.current;
    const origin = { x: 0, y: 1 };
    const paint = dotReveal(canvas.current, { width, height, pitch: PITCH, color: old, origin });
    if (!paint) return;
    paint(0);
    const opening = { value: 0 };
    const tween = gsap.to(opening, {
      value: 1,
      duration: 1.1,
      ease: "power1.inOut",
      onUpdate: () => paint(opening.value),
    });
    return () => {
      tween.kill();
      paint(1);
    };
  }, [status]);

  return (
    <section
      ref={block}
      aria-label="Request"
      className={clsx("status-hero relative overflow-hidden rounded-panel", `is-${status}`)}
    >
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      <div className="relative p-6 pt-4 sm:p-9 sm:pt-6">{children}</div>
    </section>
  );
}
