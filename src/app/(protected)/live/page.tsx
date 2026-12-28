import type { Metadata } from "next";
import { API_ROUTES } from "@/constants/api";
import { ROUTES } from "@/constants/routes";
import { LivePage } from "@/features/live-map/live-page";
import { requireUser } from "@/server/auth";
import { preloadData } from "@/server/preload";

export const metadata: Metadata = { title: "Live map" };

export default async function Page() {
  await requireUser(ROUTES.live);
  preloadData(API_ROUTES.providers);
  return <LivePage />;
}
