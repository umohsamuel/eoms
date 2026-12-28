"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useSize } from "@/hooks/use-size";
import { whenRevealed } from "@/lib/boot";
import { formatClock } from "@/lib/format";
import { openOverTime, type Life, type OpenCount } from "@/lib/insights";
import { gsap, motionAllowed } from "@/lib/motion";
import { disc, readColors, Stage } from "@/lib/stage";

const HOUR = 3_600_000;
export const TIMELINE_MS = 2 * HOUR;
const LABEL_EVERY_MS = HOUR / 2;
const REPLAY_SECONDS = 10;
const RADIUS = 0.37;

type Scale = { pitch: number; unit: number; above: number; offsetY: number };
type Props = {
  lives: Life[];
  now: number;
  /** The moment the board shows, or null while it is live. */
  moment: number | null;
  onMoment: (moment: number | null) => void;
};

/**
 * Open requests over the last two hours: people waiting above the line, jobs
 * under way below it. Dragging along it rewinds the board to that moment.
 */
export function Timeline({ lives, now, moment, onMoment }: Props) {
  const [chart, { width, height }] = useSize();
  const [hovered, setHovered] = useState<number | null>(null);
  const [replaying, setReplaying] = useState(false);
  const painter = useRef<TimelinePainter | null>(null);
  const replay = useRef<gsap.core.Tween | null>(null);

  const pitch = width < 640 ? 6 : 8;
  const columns = Math.max(2, Math.floor(width / pitch));
  const from = now - TIMELINE_MS;
  const series = useMemo(() => openOverTime(lives, from, now, columns), [lives, from, now, columns]);
  const scale = useMemo(() => fitScale(series, pitch, height), [series, pitch, height]);
  const cursor =
    moment === null
      ? columns - 1
      : Math.min(columns - 1, Math.max(0, Math.round(((moment - from) / TIMELINE_MS) * columns) - 1));
  const at = series[cursor];

  const attach = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas) return;
    const created = new TimelinePainter(canvas);
    painter.current = created;
    const cancel = whenRevealed(() => created.enter());
    return () => {
      cancel();
      created.destroy();
      painter.current = null;
    };
  }, []);

  useEffect(() => painter.current?.show(series, scale, cursor), [series, scale, cursor]);
  useEffect(() => () => void replay.current?.kill(), []);

  const stopReplay = () => {
    replay.current?.kill();
    setReplaying(false);
  };
  const goTo = (index: number) => {
    stopReplay();
    onMoment(index >= columns - 1 ? null : series[index].time);
  };
  const play = () => {
    // Starting again from the end would show nothing.
    const start = moment === null ? 0 : cursor;
    const position = { index: start };
    let last = -1;
    setReplaying(true);
    replay.current = gsap.to(position, {
      index: columns - 1,
      duration: (REPLAY_SECONDS * (columns - start)) / columns,
      ease: "none",
      onUpdate: () => {
        const index = Math.floor(position.index);
        if (index === last) return;
        last = index;
        onMoment(series[index].time);
      },
      onComplete: () => {
        setReplaying(false);
        onMoment(null);
      },
    });
  };

  const labels: number[] = [];
  for (let time = Math.ceil(from / LABEL_EVERY_MS) * LABEL_EVERY_MS; time < now; time += LABEL_EVERY_MS) {
    labels.push(time);
  }
  const place = (time: number) => ((time - from) / TIMELINE_MS) * columns * pitch;
  const x = (index: number) => (index + 0.5) * pitch;
  const pointed = hovered === null ? null : series[Math.min(hovered, columns - 1)];

  return (
    <div className="mt-6 border-t border-line pt-5">
      <div className="flex min-h-11 flex-wrap items-center gap-x-6 gap-y-2">
        <p className="font-semibold">
          {moment === null ? "Last 2 hours" : `The board at ${formatClock(moment)}`}
        </p>
        <p className="text-soft max-sm:order-last">
          <Key color="bg-tangerine" /> waiting above the line, <Key color="bg-lilac" /> on the way below
          {scale.unit > 1 && `, ${scale.unit} per dot`}
        </p>
        <div className="ml-auto flex gap-1">
          {moment !== null && (
            <Button
              variant="quiet"
              onClick={() => {
                stopReplay();
                onMoment(null);
              }}
            >
              <RotateCcw aria-hidden className="size-4" />
              Back to now
            </Button>
          )}
          <Button variant="quiet" onClick={replaying ? stopReplay : play}>
            {replaying ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}
            {replaying ? "Pause" : "Replay"}
          </Button>
        </div>
      </div>

      <div
        ref={chart}
        className="timeline relative mt-3 h-32 sm:h-40"
        onPointerMove={(event) => {
          if (event.pointerType !== "mouse") return;
          const left = event.clientX - event.currentTarget.getBoundingClientRect().left;
          setHovered(Math.min(columns - 1, Math.max(0, Math.floor(left / pitch))));
        }}
        onPointerLeave={() => setHovered(null)}
      >
        <canvas ref={attach} aria-hidden className="absolute inset-0 size-full" />
        {width > 0 && at && (
          <>
            <span
              aria-hidden
              className="timeline-head"
              style={{ transform: `translateX(${x(cursor)}px)` }}
            />
            <input
              type="range"
              className="timeline-input"
              aria-label="Rewind the board"
              aria-valuetext={moment === null ? `Now, ${describe(at)}` : `${formatClock(at.time)}, ${describe(at)}`}
              min={0}
              max={columns - 1}
              value={cursor}
              onChange={(event) => goTo(event.target.valueAsNumber)}
            />
          </>
        )}
        {pointed && hovered !== null && (
          <div
            className="tooltip bottom-full mb-2 w-max -translate-x-1/2"
            style={{ left: Math.min(Math.max(90, x(hovered)), width - 90) }}
          >
            <p className="font-semibold tabular-nums">{formatClock(pointed.time)}</p>
            <p className="text-soft">{describe(pointed)}</p>
          </div>
        )}
      </div>

      <div aria-hidden className="relative mt-2 h-5 text-xs text-soft tabular-nums">
        {width > 0 &&
          labels.map((time) => (
            <span
              key={time}
              className="absolute -translate-x-1/2"
              style={{ left: Math.max(16, place(time)), opacity: place(time) > width - 60 ? 0 : 1 }}
            >
              {formatClock(time)}
            </span>
          ))}
        <span className="absolute right-0">Now</span>
      </div>
    </div>
  );
}

const describe = ({ pending, accepted }: OpenCount) => `${pending} waiting, ${accepted} on the way`;

function Key({ color }: { color: string }) {
  return <span aria-hidden className={`mr-0.5 inline-block size-2 rounded-full ${color}`} />;
}

/** One dot is one request, unless there are too many to fit. */
function fitScale(series: OpenCount[], pitch: number, height: number): Scale {
  const rows = Math.max(4, Math.floor(height / pitch));
  const waiting = Math.max(1, ...series.map(({ pending }) => pending));
  const moving = Math.max(1, ...series.map(({ accepted }) => accepted));
  let unit = 1;
  while (Math.ceil(waiting / unit) + Math.ceil(moving / unit) > rows - 1) unit += 1;
  const above = rows - 1 - Math.ceil(moving / unit);
  return { pitch, unit, above, offsetY: height - rows * pitch };
}

class TimelinePainter {
  private stage: Stage;
  private colors: Record<"tangerine" | "lilac" | "edge" | "unlit", string>;
  private series: OpenCount[] = [];
  private scale: Scale | null = null;
  private cursor = 0;
  private entered = { share: 0 };

  constructor(canvas: HTMLCanvasElement) {
    this.colors = readColors(canvas, ["tangerine", "lilac", "edge", "unlit"]);
    this.stage = new Stage(canvas, this.paint);
  }

  show(series: OpenCount[], scale: Scale, cursor: number): void {
    Object.assign(this, { series, scale, cursor });
    this.stage.invalidate();
  }

  /** The dots grow from the oldest moment to now. */
  enter(): void {
    gsap.to(this.entered, {
      share: 1,
      duration: motionAllowed() ? 1.4 : 0,
      delay: motionAllowed() ? 0.35 : 0,
      ease: "power2.inOut",
      onUpdate: () => this.stage.invalidate(),
    });
  }

  destroy(): void {
    gsap.killTweensOf(this.entered);
    this.stage.destroy();
  }

  private paint = (context: CanvasRenderingContext2D, { width, height }: Stage): boolean => {
    context.clearRect(0, 0, width, height);
    if (!this.scale) return false;
    const { pitch, unit, above, offsetY } = this.scale;
    const columns = this.series.length;
    const paths = { waiting: [new Path2D(), new Path2D()], moving: [new Path2D(), new Path2D()], line: new Path2D() };
    const y = (row: number) => offsetY + (row + 0.5) * pitch;

    this.series.forEach(({ pending, accepted }, column) => {
      const x = (column + 0.5) * pitch;
      const growth = Math.min(1, Math.max(0, this.entered.share * 1.3 - (column / columns) * 0.3));
      const later = column > this.cursor ? 1 : 0;
      disc(paths.line, x, y(above), pitch * 0.13);
      const up = Math.ceil(pending / unit) * growth;
      const down = Math.ceil(accepted / unit) * growth;
      for (let row = 1; row <= Math.ceil(up); row += 1) {
        disc(paths.waiting[later], x, y(above - row), pitch * RADIUS * Math.min(1, up - row + 1));
      }
      for (let row = 1; row <= Math.ceil(down); row += 1) {
        disc(paths.moving[later], x, y(above + row), pitch * RADIUS * Math.min(1, down - row + 1));
      }
    });

    context.fillStyle = this.colors.edge;
    context.fill(paths.line);
    // Time after the playhead has not happened yet, as far as the board is concerned.
    [1, 0.28].forEach((alpha, later) => {
      context.globalAlpha = alpha;
      context.fillStyle = this.colors.tangerine;
      context.fill(paths.waiting[later]);
      context.fillStyle = this.colors.lilac;
      context.fill(paths.moving[later]);
    });
    context.globalAlpha = 1;
    return false;
  };
}
