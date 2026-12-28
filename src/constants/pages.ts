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
    description: "Who is waiting, how long it takes to help them, and how the last two hours went.",
  },
  requests: {
    href: ROUTES.requests,
    label: "Requests",
    description: "Every request, to search, filter and sort. Each one opens with its route and journey.",
  },
  live: {
    href: ROUTES.live,
    label: "Live map",
    description: "Where every provider is right now, and the job they are on.",
  },
  providers: {
    href: ROUTES.providers,
    label: "Providers",
    description: "Everyone in the crew, what they have completed, and how fast.",
  },
};

export const PRIVATE_ROUTES = PAGE_IDS.map((id) => PAGES[id].href);
