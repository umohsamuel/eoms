import type { Metadata } from "next";
import { LiveOperations } from "@/components/live-operations";
import { requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "Live operations" };

export default async function LivePage() {
  await requireUser("/live");
  return <LiveOperations />;
}
