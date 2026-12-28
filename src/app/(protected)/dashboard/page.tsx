import type { Metadata } from "next";
import { Overview } from "@/components/overview/overview";
import { API_ROUTES } from "@/constants/api";
import { ROUTES } from "@/constants/routes";
import { requireUser } from "@/server/auth";
import { preloadData } from "@/server/preload";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  await requireUser(ROUTES.overview);
  preloadData(API_ROUTES.requestBoard, API_ROUTES.providers);
  return <Overview />;
}
