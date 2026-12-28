import type { Metadata } from "next";
import { RequestsDashboard } from "@/components/requests-dashboard";
import { requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "Requests" };

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const entries = Object.entries(await searchParams).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string",
  );
  const query = new URLSearchParams(entries).toString();
  await requireUser(query ? `/dashboard?${query}` : "/dashboard");
  return <RequestsDashboard />;
}
