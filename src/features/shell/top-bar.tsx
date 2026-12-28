"use client";

import { PanelLeft, Search } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Wordmark } from "@/components/brand/wordmark";
import { IconButton } from "@/components/ui/icon-button";
import { PAGES } from "@/constants/pages";
import { ConnectionLabel } from "./connection-label";
import { SignOut } from "./sign-out";
import { StatusCounts } from "./status-counts";
import { ThemeToggle } from "./theme-toggle";
import { useActivePage } from "./use-active-page";

type Props = {
  onToggleRail: () => void;
  onSearch: () => void;
  showCounts: boolean;
};

export function TopBar({ onToggleRail, onSearch, showCounts }: Props) {
  return (
    <header className="top-bar sticky top-0 z-30 flex h-top-bar items-center gap-2 md:pt-4">
      <IconButton label="Toggle sidebar width" onClick={onToggleRail} className="-ml-2 max-md:hidden">
        <PanelLeft aria-hidden className="size-5" />
      </IconButton>
      <Wordmark className="h-5 md:hidden" />
      <Breadcrumb />
      <StatusCounts shown={showCounts} />

      <div className="ml-auto flex items-center gap-1">
        <div className="mr-2 md:hidden">
          <ConnectionLabel />
        </div>
        <button
          type="button"
          onClick={onSearch}
          aria-keyshortcuts="Meta+K Control+K"
          className="flex h-control items-center gap-3 rounded-full bg-panel outlined pr-2 pl-4 text-soft transition-colors hover:text-ink max-lg:hidden"
        >
          <Search aria-hidden className="size-4" />
          Find a request
          <kbd className="ml-4 rounded-full bg-well px-2 py-0.5 font-sans text-xs font-medium">
            Ctrl K
          </kbd>
        </button>
        <IconButton label="Find a request" onClick={onSearch} className="lg:hidden">
          <Search aria-hidden className="size-5" />
        </IconButton>
        <ThemeToggle />
        <div className="md:hidden">
          <SignOut compact />
        </div>
      </div>
    </header>
  );
}

function Breadcrumb() {
  const active = useActivePage();
  const page = active && PAGES[active];
  const { id } = useParams<{ id?: string }>();
  return (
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
  );
}
