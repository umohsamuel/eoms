import type { Metadata } from "next";
import { ProvidersPage } from "@/components/providers/providers-page";
import { requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "Providers" };

export default async function Page() {
  await requireUser("/providers");
  return <ProvidersPage />;
}
