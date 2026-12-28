import type { Metadata } from "next";
import { API_ROUTES } from "@/constants/api";
import { PAGES } from "@/constants/pages";
import { ROUTES, withParams } from "@/constants/routes";
import { RequestsPage } from "@/features/requests/list/requests-page";
import { parseListQuery } from "@/schemas/request-list-query";
import { requireUser } from "@/server/auth";
import { preloadData } from "@/server/preload";

export const metadata: Metadata = { title: PAGES.requests.label };

export default async function Page({ searchParams }: PageProps<"/requests">) {
  const entries = Object.entries(await searchParams).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string",
  );
  await requireUser(withParams(ROUTES.requests, Object.fromEntries(entries)));
  preloadData(API_ROUTES.requestList(parseListQuery(new URLSearchParams(entries))));
  return <RequestsPage />;
}
