import type { Route } from "next";
import { ROUTES } from "./routes";

export const PAGE_IDS = ["overview", "requests", "live", "providers"] as const;
export type PageId = (typeof PAGE_IDS)[number];

type Page = { href: Route; label: string; description: string };

/** The pages behind sign-in, by the names they have in the navigation, the tab and `llms.txt`. */
export const PAGES: Record<PageId, Page> = {
  overview: {
    href: ROUTES.overview,
    label: "Overview",
    description: "Request counts, charts for the last two hours, and recent changes.",
  },
  requests: {
    href: ROUTES.requests,
    label: "Requests",
    description: "All requests, with search, filters, sorting and CSV export.",
  },
  live: {
    href: ROUTES.live,
    label: "Live map",
    description: "Current position, status and job of each provider.",
  },
  providers: {
    href: ROUTES.providers,
    label: "Providers",
    description: "Each provider's status and completed jobs.",
  },
};

export const PRIVATE_ROUTES = PAGE_IDS.map((id) => PAGES[id].href);
