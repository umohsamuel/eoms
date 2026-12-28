"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { DotNumber } from "@/components/brand/dot-text";
import { requestRoute, requestsRoute } from "@/constants/routes";
import { MINUTE, SECOND } from "@/constants/time";
import { useNow } from "@/hooks/use-now";
import { waitingLongest, type Life } from "@/lib/insights";

const SHOWN = 6;

export function WaitingList({ lives }: { lives: Life[] }) {
  const now = useNow(5 * SECOND);
  const waiting = waitingLongest(lives);
  const minutes = (life: Life) => Math.max(0, Math.floor((now - life.created) / MINUTE));

  return (
    <section
      aria-labelledby="waiting-title"
      className="block-tangerine flex flex-col rounded-panel p-6 sm:p-7"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id="waiting-title" className="title">
          Waiting longest
        </h2>
        {waiting.length > 0 && (
          <p className="flex items-end gap-2.5" style={{ "--unlit": "transparent" } as CSSProperties}>
            <DotNumber value={minutes(waiting[0])} className="h-16" />
            <span className="font-semibold">min</span>
          </p>
        )}
      </div>
      {waiting.length === 0 ? (
        <p className="mt-10">Nobody is waiting. New requests appear here as they come in.</p>
      ) : (
        <ol className="mt-6 flex flex-1 flex-col justify-end">
          {waiting.slice(0, SHOWN).map((life, index) => (
            <li key={life.item.id} className="rise" style={{ "--i": index } as CSSProperties}>
              <Link
                href={requestRoute(life.item.id)}
                className="wait-row group relative grid grid-cols-[1fr_auto] items-center gap-x-4 rounded-inner px-4 py-2.5"
              >
                <span className="truncate font-semibold">
                  {life.item.customer}
                  <span className="ml-2 font-normal max-sm:hidden">{life.item.service}</span>
                </span>
                <span className="flex items-center gap-2 font-semibold tabular-nums">
                  {minutes(life)} min
                  <ArrowUpRight
                    aria-hidden
                    className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </span>
                <span
                  aria-hidden
                  className="wait-dots col-span-2 mt-1.5"
                  style={{ "--minutes": minutes(life) } as CSSProperties}
                />
              </Link>
            </li>
          ))}
        </ol>
      )}
      {waiting.length > SHOWN && (
        <Link
          href={requestsRoute({ status: "pending", sort: "createdAt", order: "asc" })}
          className="mt-3 w-fit rounded-full px-4 py-2 font-semibold underline underline-offset-4"
        >
          See all {waiting.length} waiting
        </Link>
      )}
    </section>
  );
}
