"use client";

import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";
import { HOME_ROUTE } from "@/constants/routes";
import type { User } from "@/types/auth";
import { LivePanel } from "./live-panel";
import { Navigation } from "./navigation";
import { SignOut } from "./sign-out";
import { SignedInAs } from "./signed-in-as";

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
        <SignedInAs user={user} />
        <SignOut />
      </div>
    </aside>
  );
}
