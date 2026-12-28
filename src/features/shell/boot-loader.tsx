"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, type CSSProperties } from "react";
import { dotColumns } from "@/components/brand/dot-text";
import { Wordmark, WORDMARK } from "@/components/brand/wordmark";
import { finishBoot, reveal } from "@/lib/boot";
import { dotReveal } from "@/lib/dot-reveal";
import { gsap, motionAllowed } from "@/lib/motion";
import { readColors } from "@/lib/stage";

const COLUMNS = dotColumns(WORDMARK);
const MIN_MS = 750;
const MAX_MS = 2_800;
const POLL_MS = 60;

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
    let exit: gsap.core.Timeline | undefined;
    void document.fonts.ready.then(() => (fontsReady = true));

    const check = () => {
      const queries = queryClient.getQueryCache().getAll();
      const settled = queries.filter(({ state }) => state.status !== "pending").length;
      const loaded = settled / Math.max(1, queries.length);
      const elapsed = performance.now() - started;
      const minimum = animate ? MIN_MS : 0;
      light(Math.min(loaded, minimum ? elapsed / minimum : 1));
      const ready = loaded === 1 && fontsReady && elapsed >= minimum;
      if (ready || elapsed >= MAX_MS) leave();
      else timer = setTimeout(check, POLL_MS);
    };

    const light = (share: number) => {
      progress.current?.querySelectorAll<SVGElement>(".dot").forEach((dot, index) => {
        dot.dataset.on = String(index < Math.round(share * COLUMNS));
      });
    };

    const leave = () => {
      light(1);
      const paint = animate && cover.current && canvas.current && openCover(cover.current, canvas.current);
      if (!paint) {
        reveal();
        finishBoot();
        return;
      }
      const opening = { value: 0 };
      exit = gsap
        .timeline({ delay: 0.18, onComplete: finishBoot })
        .to(wordmark.current, { opacity: 0, scale: 0.96, duration: 0.22, ease: "power2.in" })
        .add(() => {
          paint(0);
          cover.current!.dataset.leaving = "";
          reveal();
        })
        .to(opening, {
          value: 1,
          duration: 0.85,
          ease: "power1.inOut",
          onUpdate: () => paint(opening.value),
        });
    };

    check();
    return () => {
      clearTimeout(timer);
      exit?.kill();
    };
  }, [queryClient]);

  return (
    <div ref={cover} className="boot" role="status">
      <span className="sr-only">Starting EOMS…</span>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      <div ref={wordmark} className="relative w-[min(26rem,62vw)] bg-board p-6">
        <Wordmark className="w-full" />
        <svg
          ref={progress}
          aria-hidden
          viewBox={`0 0 ${COLUMNS} 1`}
          className="mt-[6%] w-full overflow-visible text-lilac"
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

function openCover(cover: HTMLElement, canvas: HTMLCanvasElement) {
  const colors = readColors(cover, ["board", "unlit"]);
  return dotReveal(canvas, {
    width: window.innerWidth,
    height: window.innerHeight,
    pitch: parseFloat(getComputedStyle(cover).backgroundSize),
    color: colors.board,
    dotColor: colors.unlit,
    origin: { x: 0.5, y: 0.5 },
  });
}
