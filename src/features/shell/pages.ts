"use client";

import type { Route } from "next";
import { usePathname } from "next/navigation";
import type { DotIconName } from "@/components/brand/dot-icon";
import { ROUTES } from "@/constants/routes";

type AppPage = { href: Route; label: string; icon: DotIconName };

/** The pages in the navigation, in order. The top bar and the command menu use the same list. */
export const PAGES: AppPage[] = [
  { href: ROUTES.overview, label: "Overview", icon: "overview" },
  { href: ROUTES.requests, label: "Requests", icon: "requests" },
  { href: ROUTES.live, label: "Live map", icon: "live" },
  { href: ROUTES.providers, label: "Providers", icon: "providers" },
];

export function useActivePage(): number {
  const pathname = usePathname();
  return PAGES.findIndex(({ href }) => pathname === href || pathname.startsWith(`${href}/`));
}
