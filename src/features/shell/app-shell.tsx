"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ROUTES } from "@/constants/routes";
import { SECOND } from "@/constants/time";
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

/** Where the sidebar is hidden. */
const PHONE = "(max-width: 47.99rem)";
const PAGES_WITH_COUNTS: string[] = [ROUTES.overview, ROUTES.requests];

const loadCommandMenu = () => import("./command-menu");
const CommandMenu = dynamic(loadCommandMenu, { ssr: false });
const loadPhoneMenu = () => import("./phone-menu");
const PhoneMenu = dynamic(loadPhoneMenu, { ssr: false });

export function AppShell({ user: initialUser, children }: { user: User; children: ReactNode }) {
  const pathname = usePathname();
  const { data: user = initialUser } = useCurrentUser(initialUser);
  const menu = useCommandMenu(loadCommandMenu);
  const [phoneMenu, setPhoneMenu] = useState<"unused" | "open" | "closed">("unused");
  const content = useRef<HTMLDivElement>(null);
  const [pageCounts, scrolledPast] = useScrolledPast();

  // Ready before the first tap, without holding up the page.
  useEffect(() => {
    if (!window.matchMedia(PHONE).matches) return;
    const timer = setTimeout(loadPhoneMenu, 2 * SECOND);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="shell">
      <a
        href="#content"
        className="sr-only z-50 rounded-full bg-ink px-6 py-3 font-semibold text-ground focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Skip to content
      </a>
      <Rail user={user} />
      <div ref={content} className="shell-content relative">
        <div ref={pageCounts} aria-hidden className="absolute top-[38rem] size-px" />
        <TopBar
          onToggleRail={() => content.current && toggleRail(content.current)}
          onSearch={() => menu.setOpen(true)}
          onMenu={() => setPhoneMenu("open")}
          menuOpen={phoneMenu === "open"}
          showCounts={scrolledPast || !PAGES_WITH_COUNTS.includes(pathname)}
        />
        <ConnectionBanner />
        <main id="content" tabIndex={-1} className="outline-none">
          {children}
        </main>
      </div>
      <div className="bottom-bar md:hidden">
        <div className="board rounded-full p-1">
          <Navigation layout="bottom" />
        </div>
      </div>
      {phoneMenu !== "unused" && (
        <PhoneMenu
          user={user}
          open={phoneMenu === "open"}
          onOpenChange={(open) => setPhoneMenu(open ? "open" : "closed")}
          onSearch={() => menu.setOpen(true)}
        />
      )}
      {menu.used && <CommandMenu open={menu.open} onOpenChange={menu.setOpen} />}
      <BootLoader />
    </div>
  );
}
