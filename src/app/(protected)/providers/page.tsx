import type { Metadata } from "next";
import { API_ROUTES } from "@/constants/api";
import { PAGES } from "@/constants/pages";
import { ROUTES } from "@/constants/routes";
import { ProvidersPage } from "@/features/providers/providers-page";
import { requireUser } from "@/server/auth";
import { preloadData } from "@/server/preload";

export const metadata: Metadata = { title: PAGES.providers.label };

export default async function Page() {
  await requireUser(ROUTES.providers);
  preloadData(API_ROUTES.providers, API_ROUTES.requestBoard);
  return <ProvidersPage />;
}
