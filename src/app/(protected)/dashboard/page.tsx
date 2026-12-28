import type { Metadata } from "next";
import { API_ROUTES } from "@/constants/api";
import { PAGES } from "@/constants/pages";
import { ROUTES } from "@/constants/routes";
import { Overview } from "@/features/overview/overview-page";
import { requireUser } from "@/server/auth";
import { preloadData } from "@/server/preload";

export const metadata: Metadata = { title: PAGES.overview.label };

export default async function OverviewPage() {
  await requireUser(ROUTES.overview);
  preloadData(API_ROUTES.requestBoard, API_ROUTES.providers);
  return <Overview />;
}
