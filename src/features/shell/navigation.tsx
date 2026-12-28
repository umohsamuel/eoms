"use client";

import clsx from "clsx";
import Link from "next/link";
import { DotIcon } from "@/components/brand/dot-icon";
import { PAGE_IDS, PAGES } from "@/constants/pages";
import { useRequestSummary } from "@/hooks/use-requests";
import { useActivePage } from "./use-active-page";

export function Navigation({ layout }: { layout: "rail" | "bottom" }) {
  const active = useActivePage();
  const position = active ? PAGE_IDS.indexOf(active) : 0;
  const vertical = layout === "rail";

  return (
    <nav aria-label="Main" className={clsx("relative", !vertical && "grid grid-cols-4")}>
      <span
        aria-hidden
        className={clsx(
          "nav-pill absolute top-0 left-0 rounded-full bg-lilac-block",
          vertical ? "h-12 w-full" : "h-full w-1/4",
        )}
        style={{
          transform: `translate${vertical ? "Y" : "X"}(${position * 100}%)`,
          opacity: active ? 1 : 0,
        }}
      />
      {PAGE_IDS.map((id) => (
        <Link
          key={id}
          href={PAGES[id].href}
          title={vertical ? PAGES[id].label : undefined}
          aria-current={id === active ? "page" : undefined}
          className={clsx(
            "relative flex items-center font-medium transition-colors duration-200",
            vertical
              ? "h-12 gap-4 rounded-full px-[1.0625rem]"
              : "h-14 flex-col justify-center gap-0.5 rounded-full text-[0.6875rem]",
            id === active ? "text-on-lilac" : "text-soft hover:text-ink",
          )}
        >
          <DotIcon name={id} />
          <span className={clsx(vertical && "rail-label")}>{PAGES[id].label}</span>{" "}
          {id === "requests" && <WaitingBadge vertical={vertical} />}
        </Link>
      ))}
    </nav>
  );
}

function WaitingBadge({ vertical }: { vertical: boolean }) {
  const { data: counts } = useRequestSummary();
  if (!counts?.pending) return null;
  return (
    <span
      className={clsx(
        "rounded-full bg-tangerine-block font-semibold text-on-tangerine",
        vertical
          ? "rail-badge px-2 text-xs leading-5"
          : "absolute top-1 left-[calc(50%+0.375rem)] px-1.5 text-[0.625rem] leading-4",
      )}
    >
      {counts.pending}
      <span className="sr-only"> waiting</span>
    </span>
  );
}
