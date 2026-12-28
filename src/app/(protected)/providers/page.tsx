import type { Metadata } from "next";
import { ProvidersPage } from "@/components/providers/providers-page";
import { apiPaths } from "@/lib/api-client";
import { requireUser } from "@/server/auth";
import { preloadData } from "@/server/preload";

export const metadata: Metadata = { title: "Providers" };

export default async function Page() {
  await requireUser("/providers");
  preloadData(apiPaths.providers, apiPaths.board);
  return <ProvidersPage />;
}
