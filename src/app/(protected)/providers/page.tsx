import type { Metadata } from "next";
import { ProvidersPage } from "@/components/providers/providers-page";
import { apiPaths } from "@/lib/api-client";
import { ROUTES } from "@/constants/routes";
import { requireUser } from "@/server/auth";
import { preloadData } from "@/server/preload";

export const metadata: Metadata = { title: "Providers" };

export default async function Page() {
  await requireUser(ROUTES.providers);
  preloadData(apiPaths.providers, apiPaths.board);
  return <ProvidersPage />;
}
