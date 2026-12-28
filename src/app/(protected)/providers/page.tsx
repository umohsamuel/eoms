import type { Metadata } from "next";
import { ProvidersPage } from "@/components/providers/providers-page";
import { API_ROUTES } from "@/constants/api";
import { ROUTES } from "@/constants/routes";
import { requireUser } from "@/server/auth";
import { preloadData } from "@/server/preload";

export const metadata: Metadata = { title: "Providers" };

export default async function Page() {
  await requireUser(ROUTES.providers);
  preloadData(API_ROUTES.providers, API_ROUTES.requestBoard);
  return <ProvidersPage />;
}
