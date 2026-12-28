"use client";

import Link from "next/link";
import { DotText } from "@/components/dots/dot-text";
import { HOME_ROUTE } from "@/constants/routes";
import type { User } from "@/lib/contracts";
import { Navigation } from "./navigation";
import { SignOut } from "./sign-out";
import { ConnectionLabel, Signal } from "./signal";

const ROLE_LABELS = { admin: "Operations Admin", viewer: "Read-only Viewer" };

export function Rail({ user }: { user: User }) {
  return (
    <aside className="rail board fixed inset-y-3 left-3 z-40 hidden flex-col overflow-hidden rounded-panel p-3 md:flex">
      <Link
        href={HOME_ROUTE}
        aria-label="EOMS, overview"
        className="rail-mark mt-2 mb-9 ml-[1.0625rem] w-fit rounded-sm text-ink"
      >
        <DotText text="EOMS" className="h-[1.625rem]" />
      </Link>

      <Navigation layout="rail" />

      <div className="mt-auto space-y-3">
        <div className="rail-panel rounded-inner bg-well p-3.5">
          <ConnectionLabel />
          <Signal className="mt-3 w-full" />
        </div>
        <div className="flex items-center gap-3.5 pl-1">
          <Initials name={user.name} />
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

function Initials({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="grid size-12 shrink-0 place-items-center rounded-full bg-ink font-semibold text-board"
    >
      {name
        .split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2)}
    </span>
  );
}
