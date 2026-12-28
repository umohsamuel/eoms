import type { Metadata } from "next";
import { LivePage } from "@/components/live/live-page";
import { requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "Live map" };

export default async function Page() {
  await requireUser("/live");
  return <LivePage />;
}
