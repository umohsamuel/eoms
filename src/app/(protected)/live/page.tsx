import type { Metadata } from "next";
import { API_ROUTES } from "@/constants/api";
import { PAGES } from "@/constants/pages";
import { liveProviderRoute, ROUTES } from "@/constants/routes";
import { LivePage } from "@/features/live-map/live-page";
import { requireUser } from "@/server/auth";
import { preloadData } from "@/server/preload";

export const metadata: Metadata = { title: PAGES.live.label };

export default async function Page({ searchParams }: PageProps<"/live">) {
  const { provider } = await searchParams;
  const providerId = typeof provider === "string" ? provider : null;
  await requireUser(providerId ? liveProviderRoute(providerId) : ROUTES.live);
  preloadData(API_ROUTES.providers);
  return <LivePage initialProviderId={providerId} />;
}
