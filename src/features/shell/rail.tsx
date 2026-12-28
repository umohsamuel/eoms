"use client";

import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";
import { ROLE_LABELS } from "@/constants/roles";
import { HOME_ROUTE } from "@/constants/routes";
import { initials } from "@/lib/format";
import type { User } from "@/types/auth";
import { LivePanel } from "./live-panel";
import { Navigation } from "./navigation";
import { SignOut } from "./sign-out";

export function Rail({ user }: { user: User }) {
  return (
    <aside className="rail board fixed inset-y-4 left-4 z-40 hidden flex-col overflow-hidden rounded-panel p-3 md:flex">
      <Link
        href={HOME_ROUTE}
        aria-label="EOMS, overview"
        className="rail-mark mt-2 mb-8 ml-4 w-fit rounded-mark text-ink"
      >
        <Wordmark className="h-[1.625rem]" />
      </Link>

      <Navigation layout="rail" />

      <div className="mt-auto space-y-3">
        <LivePanel />
        <div className="flex items-center gap-3 pl-4">
          <span
            aria-hidden
            className="rail-avatar grid size-9 shrink-0 place-items-center rounded-full bg-ink text-sm font-semibold text-board"
          >
            {initials(user.name)}
          </span>
          <div className="rail-label min-w-0 leading-tight whitespace-nowrap">
            <p className="font-semibold">{user.name}</p>
            <p className="text-sm text-soft">{ROLE_LABELS[user.role]}</p>
          </div>
        </div>
        <SignOut />
      </div>
    </aside>
  );
}
