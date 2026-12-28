"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useRef, type ReactNode } from "react";
import { ROUTES } from "@/constants/routes";
import { useCurrentUser } from "@/hooks/use-session";
import type { User } from "@/types/auth";
import { BootLoader } from "./boot-loader";
import { ConnectionBanner } from "./connection-banner";
import { Navigation } from "./navigation";
import { Rail } from "./rail";
import { toggleRail } from "./toggle-rail";
import { TopBar } from "./top-bar";
import { useCommandMenu } from "./use-command-menu";
import { useScrolledPast } from "./use-scrolled-past";

const PAGES_WITH_COUNTS: string[] = [ROUTES.overview, ROUTES.requests];

const loadCommandMenu = () => import("./command-menu");
const CommandMenu = dynamic(loadCommandMenu, { ssr: false });

export function AppShell({ user: initialUser, children }: { user: User; children: ReactNode }) {
  const pathname = usePathname();
  const { data: user = initialUser } = useCurrentUser(initialUser);
  const menu = useCommandMenu(loadCommandMenu);
  const content = useRef<HTMLDivElement>(null);
  const [pageCounts, scrolledPast] = useScrolledPast();

  return (
    <div className="shell">
      <a
        href="#content"
        className="sr-only z-50 rounded-full bg-lilac-block px-5 py-3 font-semibold text-on-lilac focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Rail user={user} />
      <div ref={content} className="shell-content relative">
        <div ref={pageCounts} aria-hidden className="absolute top-[38rem] size-px" />
        <TopBar
          onToggleRail={() => content.current && toggleRail(content.current)}
          onSearch={() => menu.setOpen(true)}
          showCounts={scrolledPast || !PAGES_WITH_COUNTS.includes(pathname)}
        />
        <ConnectionBanner />
        <main id="content" tabIndex={-1} className="outline-none">
          {children}
        </main>
      </div>
      <div className="board fixed inset-x-3 bottom-3 z-40 rounded-full p-1.5 md:hidden">
        <Navigation layout="bottom" />
      </div>
      {menu.used && <CommandMenu open={menu.open} onOpenChange={menu.setOpen} />}
      <BootLoader />
    </div>
  );
}
