"use client";

import clsx from "clsx";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DotIcon, type DotIconName } from "@/components/dots/dot-icon";
import { ROUTES } from "@/constants/routes";
import { useRequestSummary } from "@/hooks/use-operations";

export const PAGES: { href: Route; label: string; icon: DotIconName }[] = [
  { href: ROUTES.overview, label: "Overview", icon: "overview" },
  { href: ROUTES.requests, label: "Requests", icon: "requests" },
  { href: ROUTES.live, label: "Live map", icon: "live" },
  { href: ROUTES.providers, label: "Providers", icon: "providers" },
];

export function useActivePage(): number {
  const pathname = usePathname();
  return PAGES.findIndex(({ href }) => pathname === href || pathname.startsWith(`${href}/`));
}

export function Navigation({ layout }: { layout: "rail" | "bottom" }) {
  const active = useActivePage();
  const { data: counts } = useRequestSummary();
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
          transform: `translate${vertical ? "Y" : "X"}(${Math.max(0, active) * 100}%)`,
          opacity: active < 0 ? 0 : 1,
        }}
      />
      {PAGES.map(({ href, label, icon }, index) => (
        <Link
          key={href}
          href={href}
          title={vertical ? label : undefined}
          aria-current={index === active ? "page" : undefined}
          className={clsx(
            "relative flex items-center font-medium transition-colors duration-200",
            vertical
              ? "h-12 gap-4 rounded-full px-[1.0625rem]"
              : "h-14 flex-col justify-center gap-0.5 rounded-full text-[0.6875rem]",
            index === active ? "text-on-lilac" : "text-soft hover:text-ink",
          )}
        >
          <DotIcon name={icon} />
          <span className={clsx(vertical && "rail-label")}>{label}</span>{" "}
          {href === ROUTES.requests && Boolean(counts?.pending) && (
            <span
              className={clsx(
                "rounded-full bg-tangerine-block font-semibold text-on-tangerine",
                vertical
                  ? "rail-badge px-2 text-xs leading-5"
                  : "absolute top-1 left-[calc(50%+0.375rem)] px-1.5 text-[0.625rem] leading-4",
              )}
            >
              {counts?.pending}
              <span className="sr-only"> waiting</span>
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
