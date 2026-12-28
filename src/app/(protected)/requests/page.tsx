import type { Metadata } from "next";
import { RequestsPage } from "@/components/requests/requests-page";
import { apiPaths } from "@/lib/api-client";
import { parseListQuery } from "@/lib/list-query";
import { requireUser } from "@/server/auth";
import { preloadData } from "@/server/preload";

export const metadata: Metadata = { title: "Requests" };

export default async function Page({ searchParams }: PageProps<"/requests">) {
  const entries = Object.entries(await searchParams).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string",
  );
  const params = new URLSearchParams(entries);
  await requireUser(params.size > 0 ? `/requests?${params}` : "/requests");
  preloadData(apiPaths.requests(parseListQuery(params)));
  return <RequestsPage />;
}
