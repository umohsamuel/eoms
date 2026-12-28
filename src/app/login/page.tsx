import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { safeReturnPath } from "@/lib/navigation";
import { getCurrentUser } from "@/server/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const returnTo = safeReturnPath(typeof params.next === "string" ? params.next : null);
  if (await getCurrentUser()) redirect(returnTo);

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Operations dashboard</h1>
      <p className="mt-1 text-muted">Sign in with your test account.</p>
      <LoginForm returnTo={returnTo} sessionExpired={params.reason === "expired"} />
    </main>
  );
}
