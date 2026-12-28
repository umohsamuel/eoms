"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, type CSSProperties } from "react";
import { dotColumns } from "@/components/brand/dot-text";
import { Wordmark, WORDMARK } from "@/components/brand/wordmark";
import { finishBoot, reveal } from "@/lib/boot";
import { dotReveal } from "@/lib/dot-reveal";
import { eachFrame, easeInOut, motionAllowed } from "@/lib/motion";

const COLUMNS = dotColumns(WORDMARK);
const MIN_MS = 750;
const MAX_MS = 2_800;
const POLL_MS = 60;
const OPEN_MS = 850;

export function BootLoader() {
  const queryClient = useQueryClient();
  const cover = useRef<HTMLDivElement>(null);
  const wordmark = useRef<HTMLDivElement>(null);
  const progress = useRef<SVGSVGElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (document.documentElement.dataset.boot !== "") return;
    const animate = motionAllowed();
    const started = performance.now();
    let fontsReady = false;
    let timer: ReturnType<typeof setTimeout>;
    void document.fonts.ready.then(() => (fontsReady = true));

    const check = () => {
      const queries = queryClient.getQueryCache().getAll();
      const settled = queries.filter(({ state }) => state.status !== "pending").length;
      const loaded = settled / Math.max(1, queries.length);
      const elapsed = performance.now() - started;
      const minimum = animate ? MIN_MS : 0;
      light(Math.min(loaded, minimum ? elapsed / minimum : 1));
      const ready = loaded === 1 && fontsReady && elapsed >= minimum;
      if (ready || elapsed >= MAX_MS) void leave();
      else timer = setTimeout(check, POLL_MS);
    };

    const light = (share: number) => {
      progress.current?.querySelectorAll<SVGElement>(".dot").forEach((dot, index) => {
        dot.dataset.on = String(index < Math.round(share * COLUMNS));
      });
    };

    const leave = async () => {
      light(1);
      if (animate && cover.current && wordmark.current && canvas.current) {
        await openCover(cover.current, wordmark.current, canvas.current);
      }
      finishBoot();
    };

    check();
    return () => clearTimeout(timer);
  }, [queryClient]);

  return (
    <div ref={cover} className="boot" role="status">
      <span className="sr-only">Starting EOMS…</span>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full text-unlit" />
      <div ref={wordmark} className="boot-mark relative w-[min(26rem,62vw)] bg-board p-6">
        <Wordmark className="w-full" />
        <svg
          ref={progress}
          aria-hidden
          viewBox={`0 0 ${COLUMNS} 1`}
          className="mt-[6%] w-full overflow-visible text-progress"
        >
          {Array.from({ length: COLUMNS }, (_, index) => (
            <circle
              key={index}
              className="dot"
              data-on={false}
              cx={index + 0.5}
              cy={0.5}
              r={0.41}
              style={{ "--i": 0 } as CSSProperties}
            />
          ))}
        </svg>
      </div>
    </div>
  );
}

/** Fades the wordmark, then opens the cover dot by dot, from the middle. */
async function openCover(
  cover: HTMLElement,
  wordmark: HTMLElement,
  canvas: HTMLCanvasElement,
): Promise<void> {
  const { backgroundColor, backgroundSize } = getComputedStyle(cover);
  const paint = dotReveal(canvas, {
    width: window.innerWidth,
    height: window.innerHeight,
    pitch: parseFloat(backgroundSize),
    color: backgroundColor,
    dotColor: getComputedStyle(canvas).color,
    origin: { x: 0.5, y: 0.5 },
  });
  if (!paint) return;
  await wordmark.animate(
    { opacity: 0, scale: 0.96 },
    { delay: 180, duration: 220, easing: "ease-in" },
  ).finished;
  paint(0);
  cover.dataset.leaving = "";
  reveal();
  await eachFrame(OPEN_MS, (progress) => paint(easeInOut(progress)));
}
