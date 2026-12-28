"use client";

import { useMemo, useRef, useState } from "react";
import { useSize } from "@/hooks/use-size";
import { formatClock, plural } from "@/lib/format";
import { LATEST_JOBS, timeToAccept, type Life, type WaitGroup } from "@/lib/insights";
import { gsap, motionAllowed, useGSAP } from "@/lib/motion";
import { onceInView } from "@/lib/scroll";
import { layoutSwarm, MAX_RADIUS } from "@/lib/swarm";

const ROW_HEIGHT = 62;
/** Room at both ends of the axis, so that no disc or label sticks out. */
const MARGIN = MAX_RADIUS * 2;
/** Entrance speed. Every disc runs at the same pace and stops at its own time. */
const SECONDS_PER_MINUTE = 0.11;

/** How long the latest accepted requests had waited: one disc per request, a line at the median. */
export function AcceptTimes({ lives }: { lives: Life[] }) {
  const groups = useMemo(() => timeToAccept(lives), [lives]);
  const [plot, { width }] = useSize();
  const longest = Math.max(4, ...groups.flatMap(({ waits }) => waits.map(({ minutes }) => minutes)));
  const step = longest > 60 ? 20 : longest > 24 ? 10 : longest > 12 ? 4 : 2;
  const end = Math.ceil(longest / step) * step;
  const x = (minutes: number) => MARGIN + (minutes / end) * (width - MARGIN * 2);
  const ticks = Array.from({ length: end / step + 1 }, (_, index) => index * step);
  const [slowest] = groups;

  const { radius, rows } = useMemo(() => {
    const place = (minutes: number) => MARGIN + (minutes / end) * (width - MARGIN * 2);
    const columns = groups.map(({ waits }) => waits.map(({ minutes }) => place(minutes)));
    const { radius, offsets } = layoutSwarm(columns, ROW_HEIGHT);
    return {
      radius,
      rows: groups.map(({ waits }, row) =>
        waits.map((wait, index) => ({ ...wait, x: columns[row][index], y: offsets[row][index] })),
      ),
    };
  }, [groups, end, width]);

  return (
    <section aria-labelledby="accept-title" className="panel p-6 sm:p-7">
      <h2 id="accept-title" className="title">
        Time to accept
      </h2>
      <p className="mt-1 text-soft">
        {slowest
          ? `${slowest.service} waits longest, typically ${slowest.median.toFixed(1)} minutes. Each dot is one of the last ${LATEST_JOBS} jobs.`
          : "Nothing has been accepted yet."}
      </p>
      <div ref={plot} className="relative mt-6">
        {width > 0 && (
          <>
            {groups.map((group, index) => (
              <Row
                key={group.service}
                group={group}
                discs={rows[index]}
                radius={radius}
                median={x(group.median)}
                width={width}
              />
            ))}
            <div aria-hidden className="relative h-5 border-t border-line text-xs text-soft tabular-nums">
              {ticks.map((tick) => (
                <span key={tick} className="absolute top-1.5 -translate-x-1/2 whitespace-nowrap" style={{ left: x(tick) }}>
                  {tick === end ? `${tick} min` : tick}
                </span>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

type RowProps = {
  group: WaitGroup;
  discs: (WaitGroup["waits"][number] & { x: number; y: number })[];
  radius: number;
  median: number;
  width: number;
};

function Row({ group, discs, radius, median, width }: RowProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const row = useRef<SVGSVGElement>(null);
  const pointed = hovered === null ? undefined : discs[hovered];

  useGSAP(
    () => {
      if (!row.current || !motionAllowed()) return;
      const race = gsap.from(gsap.utils.toArray("circle", row.current), {
        x: (index) => MARGIN - discs[index].x,
        duration: (index) => 0.2 + discs[index].minutes * SECONDS_PER_MINUTE,
        ease: "none",
        paused: true,
      });
      return onceInView(row.current, () => race.play());
    },
    // Only the first appearance races; later data and resizes simply redraw.
    { scope: row, dependencies: [] },
  );

  return (
    <div className="relative border-t border-line pt-3">
      <p className="flex justify-between gap-4 text-sm">
        <span className="font-medium">{group.service}</span>
        <span className="text-soft">median {group.median.toFixed(1)} min</span>
      </p>
      <svg
        ref={row}
        role="img"
        aria-label={`${group.service}: median ${group.median.toFixed(1)} minutes over ${plural(group.waits.length, "job")}`}
        width={width}
        height={ROW_HEIGHT}
        className="block overflow-visible"
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const nearest = discs
            .map((item, index) => ({
              index,
              distance: Math.hypot(
                item.x - (event.clientX - box.left),
                ROW_HEIGHT / 2 + item.y - (event.clientY - box.top),
              ),
            }))
            .sort((a, b) => a.distance - b.distance)[0];
          setHovered(nearest && nearest.distance < 18 ? nearest.index : null);
        }}
        onPointerLeave={() => setHovered(null)}
      >
        <line
          x1={median}
          x2={median}
          y1={4}
          y2={ROW_HEIGHT - 4}
          className="stroke-ink"
          strokeWidth={2}
          strokeLinecap="round"
        />
        {discs.map((item, index) => (
          <circle
            key={item.life.item.id}
            cx={item.x}
            cy={ROW_HEIGHT / 2 + item.y}
            r={index === hovered ? radius + 2 : radius}
            className="fill-lilac stroke-panel"
            strokeWidth={2}
          />
        ))}
      </svg>
      {pointed && (
        <div
          className="tooltip w-max -translate-x-1/2"
          style={{
            left: Math.min(Math.max(90, pointed.x), width - 90),
            bottom: ROW_HEIGHT / 2 - pointed.y + MARGIN,
          }}
        >
          <p className="font-semibold">{pointed.minutes.toFixed(1)} min</p>
          <p className="text-soft">
            {pointed.life.item.id}, {formatClock(pointed.life.accepted)}
          </p>
        </div>
      )}
    </div>
  );
}
