"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useCurrentUser } from "@/hooks/use-operations";
import type { User } from "@/lib/contracts";
import { HOME_PATH } from "@/lib/navigation";
import { BootLoader } from "./boot-loader";
import { ConnectionBanner } from "./connection-banner";
import { Navigation } from "./navigation";
import { Rail } from "./rail";
import { TopBar } from "./top-bar";

/** These open with the same counts, larger, so the top bar holds its own back until they scroll away. */
const PAGES_WITH_COUNTS = [HOME_PATH, "/requests"];

const loadCommandMenu = () => import("./command-menu");
const CommandMenu = dynamic(loadCommandMenu, { ssr: false });
/** Late enough not to compete with the page, early enough for the first Ctrl+K. */
const PRELOAD_MENU_MS = 3_000;

/** The frame around every signed-in page. Pages render as its children. */
export function AppShell({ user: initialUser, children }: { user: User; children: ReactNode }) {
  const pathname = usePathname();
  const { data: user = initialUser } = useCurrentUser(initialUser);
  const [menu, setMenu] = useState<"unused" | "open" | "closed">("unused");
  const content = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      setMenu((state) => (state === "open" ? "closed" : "open"));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void loadCommandMenu(), PRELOAD_MENU_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!sentinel.current) return;
    const observer = new IntersectionObserver(([entry]) =>
      setScrolled(!entry.isIntersecting && entry.boundingClientRect.top < 0),
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, []);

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
        <div ref={sentinel} aria-hidden className="absolute top-[38rem] size-px" />
        <TopBar
          onToggleRail={() => content.current && toggleRail(content.current)}
          onSearch={() => setMenu("open")}
          showCounts={scrolled || !PAGES_WITH_COUNTS.includes(pathname)}
        />
        <ConnectionBanner />
        <main id="content" tabIndex={-1} className="outline-none">
          {children}
        </main>
      </div>
      <div className="board fixed inset-x-3 bottom-3 z-40 rounded-full p-1.5 md:hidden">
        <Navigation layout="bottom" />
      </div>
      {menu !== "unused" && (
        <CommandMenu
          open={menu === "open"}
          onOpenChange={(open) => setMenu(open ? "open" : "closed")}
        />
      )}
      <BootLoader />
    </div>
  );
}

/**
 * The page takes its new width at once and then slides into place, so its
 * layout is worked out one time instead of on every frame.
 */
function toggleRail(content: HTMLElement): void {
  const root = document.documentElement;
  const left = () => parseFloat(getComputedStyle(content).paddingLeft);
  const before = left();
  const narrow = before < 150;
  root.dataset.rail = narrow ? "wide" : "narrow";
  try {
    localStorage.setItem("rail", root.dataset.rail);
  } catch {
    // Storage can be blocked. The choice then lasts until the page is reloaded.
  }
  content.animate([{ transform: `translateX(${before - left()}px)` }, { transform: "none" }], {
    duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 420,
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
  });
}
