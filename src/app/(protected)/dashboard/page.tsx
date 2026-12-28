import type { Metadata } from "next";
import { Overview } from "@/components/overview/overview";
import { apiPaths } from "@/lib/api-client";
import { requireUser } from "@/server/auth";
import { preloadData } from "@/server/preload";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  await requireUser("/dashboard");
  preloadData(apiPaths.board, apiPaths.providers);
  return <Overview />;
}
