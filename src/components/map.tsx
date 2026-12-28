"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/feedback";

/** Leaflet needs `window`, and only two screens use it, so it loads on demand. */
export const LazyMap = dynamic(() => import("./map-view"), {
  ssr: false,
  loading: () => <Skeleton className="h-full rounded-none" />,
});
