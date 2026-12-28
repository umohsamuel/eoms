import type { Metadata } from "next";
import { API_ROUTES } from "@/constants/api";
import { requestRoute } from "@/constants/routes";
import { RequestDetails } from "@/features/requests/details/request-details";
import { requireUser } from "@/server/auth";
import { preloadData } from "@/server/preload";

export async function generateMetadata({
  params,
}: PageProps<"/requests/[id]">): Promise<Metadata> {
  return { title: decodeURIComponent((await params).id) };
}

export default async function RequestPage({ params }: PageProps<"/requests/[id]">) {
  const id = decodeURIComponent((await params).id);
  const user = await requireUser(requestRoute(id));
  preloadData(API_ROUTES.request(id), API_ROUTES.providers);
  return <RequestDetails key={id} id={id} user={user} />;
}
