import type { Metadata } from "next";
import { RequestDetails } from "@/components/requests/request-details";
import { requireUser } from "@/server/auth";

export async function generateMetadata({
  params,
}: PageProps<"/requests/[id]">): Promise<Metadata> {
  return { title: decodeURIComponent((await params).id) };
}

export default async function RequestPage({ params }: PageProps<"/requests/[id]">) {
  const id = decodeURIComponent((await params).id);
  const user = await requireUser(`/requests/${encodeURIComponent(id)}`);
  return <RequestDetails key={id} id={id} user={user} />;
}
