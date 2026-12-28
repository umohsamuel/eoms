import type { Metadata } from "next";
import { LivePage } from "@/components/live/live-page";
import { apiPaths } from "@/lib/api-client";
import { ROUTES } from "@/constants/routes";
import { requireUser } from "@/server/auth";
import { preloadData } from "@/server/preload";

export const metadata: Metadata = { title: "Live map" };

export default async function Page() {
  await requireUser(ROUTES.live);
  preloadData(apiPaths.providers);
  return <LivePage />;
}
