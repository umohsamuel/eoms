"use client";

import clsx from "clsx";
import { Moon, PanelLeft, Search, Sun } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { RequestGlyph } from "@/components/domain/status";
import { DotText } from "@/components/dots/dot-text";
import { REQUEST_STATUS_LABELS, REQUEST_STATUSES } from "@/constants/requests";
import { requestsRoute } from "@/constants/routes";
import { useRequestSummary } from "@/hooks/use-requests";
import { toggleTheme, useTheme } from "@/lib/theme";
import { PAGES, useActivePage } from "./navigation";
import { SignOut } from "./sign-out";
import { ConnectionLabel } from "./signal";

type Props = {
  onToggleRail: () => void;
  onSearch: () => void;
  showCounts: boolean;
};

export function TopBar({ onToggleRail, onSearch, showCounts }: Props) {
  const page = PAGES[useActivePage()];
  const { id } = useParams<{ id?: string }>();

  return (
    <header className="top-bar sticky top-0 z-30 flex h-[4.75rem] items-center gap-2 pt-1">
      <button
        type="button"
        onClick={onToggleRail}
        aria-label="Toggle sidebar width"
        className="icon-button -ml-2 max-md:hidden"
      >
        <PanelLeft aria-hidden className="size-5" />
      </button>
      <DotText text="EOMS" className="h-5 md:hidden" />

      <p className="flex min-w-0 items-center gap-2 font-semibold max-md:sr-only">
        {id && page ? (
          <>
            <Link href={page.href} className="text-soft hover:text-ink">
              {page.label}
            </Link>
            <span aria-hidden className="text-soft">
              /
            </span>
            <span className="tabular-nums">{decodeURIComponent(id)}</span>
          </>
        ) : (
          page?.label
        )}
      </p>

      <Counts shown={showCounts} />

      <div className="ml-auto flex items-center gap-1">
        <div className="mr-2 md:hidden">
          <ConnectionLabel />
        </div>
        <button
          type="button"
          onClick={onSearch}
          aria-keyshortcuts="Meta+K Control+K"
          className="flex h-11 items-center gap-3 rounded-full bg-panel pr-2.5 pl-4 text-soft transition-colors hover:text-ink max-lg:hidden"
        >
          <Search aria-hidden className="size-4" />
          Find a request
          <kbd className="ml-4 rounded-full bg-well px-2.5 py-0.5 font-sans text-xs font-medium">
            Ctrl K
          </kbd>
        </button>
        <button
          type="button"
          onClick={onSearch}
          aria-label="Find a request"
          className="icon-button lg:hidden"
        >
          <Search aria-hidden className="size-5" />
        </button>
        <ThemeToggle />
        <div className="md:hidden">
          <SignOut compact />
        </div>
      </div>
    </header>
  );
}

function Counts({ shown }: { shown: boolean }) {
  const { data } = useRequestSummary();
  if (!data) return null;
  return (
    <ul
      aria-label="Requests by status"
      inert={!shown}
      className={clsx("docked-counts ml-6 flex gap-1 max-lg:hidden", shown && "is-shown")}
    >
      {REQUEST_STATUSES.map((status) => (
        <li key={status}>
          <Link
            href={requestsRoute({ status })}
            title={REQUEST_STATUS_LABELS[status]}
            className="flex h-9 items-center gap-2 rounded-full px-2.5 font-semibold transition-colors hover:bg-panel"
          >
            <RequestGlyph status={status} />
            <span className="sr-only">{REQUEST_STATUS_LABELS[status]}: </span>
            {data[status]}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ThemeToggle() {
  const theme = useTheme();
  const Icon = theme === "dark" ? Sun : Moon;
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === "dark" ? "Use light theme" : "Use dark theme"}
      className="icon-button"
    >
      <Icon key={theme} aria-hidden className="theme-icon size-5" />
    </button>
  );
}
