"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { DotNumber } from "@/components/dots/dot-text";
import { Segmented } from "@/components/ui/segmented";
import { REQUEST_STATUS_LABELS, RequestGlyph } from "@/components/ui/status";
import { useNow } from "@/hooks/use-now";
import { useSize } from "@/hooks/use-size";
import { discPosition, groupEdges, layoutBoard } from "@/lib/board-layout";
import { whenRevealed } from "@/lib/boot";
import { REQUEST_STATUSES, type RequestStatus } from "@/lib/contracts";
import { formatClock, formatDuration } from "@/lib/format";
import {
  countsAt,
  groupBy,
  lastChange,
  openOverTime,
  statusAt,
  type Group,
  type Grouping,
  type Life,
} from "@/lib/insights";
import { BoardScene, type Placement } from "./board-scene";
import { Timeline, TIMELINE_MS } from "./timeline";

const GROUPINGS = [
  { value: "status", label: "Status" },
  { value: "time", label: "Arrival" },
  { value: "service", label: "Service" },
] as const satisfies { value: Grouping; label: string }[];

const PEAK_SAMPLES = 60;

/** Every request as a disc on one board, now or at any moment of the last two hours. */
export function Board({ lives }: { lives: Life[] }) {
  const router = useRouter();
  const clock = useNow(5_000);
  // The board shows what is known, even when that is newer than the clock's last step.
  const now = useMemo(() => Math.max(clock, lastChange(lives)), [clock, lives]);
  const [grouping, setGrouping] = useState<Grouping>("status");
  const [moment, setMoment] = useState<number | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [field, { width, height }] = useSize();
  const scene = useRef<BoardScene | null>(null);
  const shown = useRef<Grouping | null>(null);

  const time = moment ?? now;
  const groups = useMemo(() => groupBy(grouping, lives, time, now), [grouping, lives, time, now]);

  // Sized for the fullest the board has been, so that rewinding never changes its scale.
  const layout = useMemo(() => {
    if (width === 0) return null;
    const counts = countsAt(lives, now);
    const past = openOverTime(lives, now - TIMELINE_MS, now, PEAK_SAMPLES);
    const peak = (key: "pending" | "accepted") => Math.max(...past.map((point) => point[key]));
    const sizes = (key: Grouping) => groupBy(key, lives, now, now).map((group) => group.lives.length);
    return layoutBoard(
      [
        [peak("pending"), peak("accepted"), counts.completed, counts.cancelled],
        sizes("time"),
        sizes("service"),
      ],
      width,
      height,
      width < 640 ? 22 : 32,
    );
  }, [lives, now, width, height]);

  const placements = useMemo<Placement[]>(() => {
    if (!layout) return [];
    return groups.flatMap((group, groupIndex) =>
      group.lives.map((life, index) => ({
        id: life.item.id,
        status: statusAt(life, time)!,
        ...discPosition(layout, groups.length, groupIndex, index),
      })),
    );
  }, [groups, layout, time]);

  const attach = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas) return;
    const created = new BoardScene(canvas);
    scene.current = created;
    return () => {
      created.destroy();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    if (!layout) return;
    return whenRevealed(() => {
      const changed = shown.current !== grouping;
      const mode = shown.current === null ? "first" : changed ? "regroup" : moment ? "rewind" : "live";
      shown.current = grouping;
      scene.current?.arrange(layout, placements, mode);
    });
  }, [layout, placements, grouping, moment]);

  const discAt = (event: PointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const reach = (layout?.pitch ?? 0) * 0.65;
    const id = placements.find((disc) => Math.hypot(disc.x - x, disc.y - y) < reach)?.id ?? null;
    return { x, y, id };
  };

  const hovered = placements.find(({ id }) => id === hoveredId);
  const hoveredLife = lives.find(({ item }) => item.id === hoveredId);
  const edges = layout ? groupEdges(layout, groups.length) : [];

  return (
    <section aria-labelledby="board-title" className="board rounded-panel p-5 sm:p-7">
      <h2 id="board-title" className="sr-only">
        Request board
      </h2>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Segmented
          label="Group requests by"
          options={GROUPINGS}
          value={grouping}
          onChange={setGrouping}
        />
        {grouping === "status" ? (
          <p className="text-soft max-sm:hidden">Each disc is one request.</p>
        ) : (
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            {REQUEST_STATUSES.map((status) => (
              <li key={status} className="flex items-center gap-2 text-soft">
                <RequestGlyph status={status} />
                {REQUEST_STATUS_LABELS[status]}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div key={grouping} className="relative mt-5 h-[6.75rem]">
        {edges.map(({ left, width }, index) => (
          <div
            key={groups[index].key}
            className="rise absolute bottom-0"
            style={{ left, width, "--i": index } as CSSProperties}
          >
            <GroupHeader group={groups[index]} grouping={grouping} narrow={width < 40 && index % 2 > 0} />
          </div>
        ))}
      </div>

      <div
        ref={field}
        role="img"
        aria-label={`${placements.length} requests as discs, grouped by ${grouping}. The requests page lists them all.`}
        className="relative mt-3 h-44 sm:h-52"
        style={{ cursor: hoveredId ? "pointer" : undefined }}
        onPointerMove={(event) => {
          const { id, ...pointer } = discAt(event);
          scene.current?.point(event.pointerType === "mouse" ? pointer : null);
          setHoveredId(event.pointerType === "mouse" ? id : null);
        }}
        onPointerLeave={() => {
          scene.current?.point(null);
          setHoveredId(null);
        }}
        onClick={(event) => {
          const { id } = discAt(event);
          if (id) router.push(`/requests/${id}`);
        }}
      >
        <canvas ref={attach} aria-hidden className="absolute inset-0 size-full" />
        {hovered && hoveredLife && layout && (
          <DiscTooltip
            life={hoveredLife}
            status={hovered.status}
            time={time}
            x={hovered.x}
            y={hovered.y - layout.pitch * 0.6}
            fieldWidth={width}
          />
        )}
      </div>

      <Timeline lives={lives} now={now} moment={moment} onMoment={setMoment} />
    </section>
  );
}

function GroupHeader({
  group,
  grouping,
  narrow,
}: {
  group: Group;
  grouping: Grouping;
  narrow: boolean;
}) {
  const count = group.lives.length;
  if (grouping === "status") {
    const status = group.key as RequestStatus;
    return (
      <Link href={`/requests?status=${status}`} className="group block w-fit rounded-lg">
        <DotNumber value={count} className="h-8 sm:h-16" testId={`count-${status}`} />{" "}
        <span className="mt-3 flex items-center gap-2 font-medium group-hover:underline max-sm:text-xs">
          <RequestGlyph status={status} className="max-sm:hidden" />
          {REQUEST_STATUS_LABELS[status]}
        </span>
      </Link>
    );
  }
  const byTime = grouping === "time";
  return (
    <>
      <DotNumber value={count} className={byTime ? "h-4 sm:h-6" : "h-8 sm:h-12"} />
      <p className={byTime ? "mt-2 text-xs text-soft tabular-nums" : "mt-3 font-medium max-sm:text-xs"}>
        {byTime ? <span className={narrow ? "invisible" : ""}>{formatClock(group.start!)}</span> : group.key}
      </p>
    </>
  );
}

const TOOLTIP_WIDTH = 224;

function DiscTooltip({
  life,
  status,
  time,
  x,
  y,
  fieldWidth,
}: {
  life: Life;
  status: RequestStatus;
  time: number;
  x: number;
  y: number;
  fieldWidth: number;
}) {
  const { item, created, accepted, closed } = life;
  const left = Math.min(Math.max(0, x - TOOLTIP_WIDTH / 2), fieldWidth - TOOLTIP_WIDTH);
  return (
    <div className="tooltip" style={{ left, bottom: `calc(100% - ${y}px)`, width: TOOLTIP_WIDTH }}>
      <p className="flex items-center justify-between font-semibold">
        <span className="tabular-nums">{item.id}</span>
        <RequestGlyph status={status} />
      </p>
      <p>{item.customer}</p>
      <p className="text-soft">
        {item.service}, waited {formatDuration(Math.min(time, accepted, closed) - created)}
      </p>
    </div>
  );
}
