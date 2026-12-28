import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { loginRoute } from "@/constants/routes";
import type { User } from "@/lib/contracts";
import { getRuntime } from "./runtime";
import { SESSION_COOKIE } from "./sessions";

export async function getCurrentUser(): Promise<User | null> {
  const lookup = getRuntime().sessions.find((await cookies()).get(SESSION_COOKIE)?.value);
  return lookup.state === "active" ? lookup.session.user : null;
}

/**
 * Called by every protected page, not just their layout: layouts do not run
 * again on client-side navigation, so a check there alone could be stale.
 */
export async function requireUser(returnTo: string): Promise<User> {
  const lookup = getRuntime().sessions.find((await cookies()).get(SESSION_COOKIE)?.value);
  if (lookup.state === "active") return lookup.session.user;
  redirect(loginRoute({ next: returnTo, reason: lookup.state === "expired" ? "expired" : undefined }));
}
