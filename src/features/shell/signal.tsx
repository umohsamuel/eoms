"use client";

import clsx from "clsx";
import { useEffect, useRef } from "react";
import { disc, readColors, Stage } from "@/lib/stage";
import type { ConnectionStatus } from "@/realtime/live-connection";
import { useConnectionStatus, useFeedCounts } from "@/realtime/use-connection";

const CONNECTION_LABELS: Record<ConnectionStatus, string> = {
  connecting: "Connecting",
  live: "Live",
  reconnecting: "Reconnecting",
  paused: "Updates paused",
};

const COLUMNS = 25;
const ROWS = 5;
const STEP_MS = 500;
const DECAY = 0.5;

export function Signal({ className }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { applied } = useFeedCounts();
  const latest = useRef(applied);
  const live = useConnectionStatus() === "live";

  useEffect(() => {
    latest.current = applied;
  }, [applied]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const levels = Array<number>(COLUMNS).fill(0);
    const colors = readColors(element, ["unlit", "lilac", "tangerine"]);

    const stage = new Stage(element, (context, { width, height }) => {
      const pitch = width / COLUMNS;
      const lit = new Path2D();
      const unlit = new Path2D();
      levels.forEach((level, column) => {
        for (let row = 0; row < ROWS; row += 1) {
          const on = row < level || row === 0;
          disc(on ? lit : unlit, (column + 0.5) * pitch, height - (row + 0.5) * pitch, pitch * 0.36);
        }
      });
      context.clearRect(0, 0, width, height);
      context.fillStyle = colors.unlit;
      context.fill(unlit);
      context.fillStyle = live ? colors.lilac : colors.tangerine;
      context.fill(lit);
      return false;
    });

    if (!live) return () => stage.destroy();
    let seen = latest.current;
    const timer = setInterval(() => {
      const arrived = latest.current - seen;
      seen = latest.current;
      levels.push(Math.min(ROWS, Math.max(arrived, Math.floor(levels.at(-1)! * DECAY))));
      levels.shift();
      stage.invalidate();
    }, STEP_MS);
    return () => {
      clearInterval(timer);
      stage.destroy();
    };
  }, [live]);

  return <canvas ref={canvas} aria-hidden className={className} style={{ aspectRatio: COLUMNS / ROWS }} />;
}

export function ConnectionLabel() {
  const status = useConnectionStatus();
  return (
    <p role="status" className="flex items-center gap-2 font-medium whitespace-nowrap">
      <span
        aria-hidden
        className={clsx(
          "size-2 shrink-0 rounded-full",
          status === "live" ? "breathe bg-lilac" : "bg-tangerine",
        )}
      />
      <span className="sr-only">Live updates: </span>
      {CONNECTION_LABELS[status]}
    </p>
  );
}
