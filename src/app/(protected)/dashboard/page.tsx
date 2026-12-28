import type { Metadata } from "next";
import { Overview } from "@/components/overview/overview";
import { requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  await requireUser("/dashboard");
  return <Overview />;
}
