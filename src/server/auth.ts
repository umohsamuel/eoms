import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { loginRoute } from "@/constants/routes";
import { SESSION_COOKIE } from "@/constants/session";
import type { User } from "@/types/auth";
import { getRuntime } from "./runtime";
import type { SessionLookup } from "./sessions";

async function findSession(): Promise<SessionLookup> {
  const cookie = (await cookies()).get(SESSION_COOKIE);
  return getRuntime().sessions.find(cookie?.value);
}

export async function getCurrentUser(): Promise<User | null> {
  const lookup = await findSession();
  return lookup.state === "active" ? lookup.session.user : null;
}

/**
 * Called by every protected page, not just their layout: layouts do not run
 * again on client-side navigation, so a check there alone could be stale.
 */
export async function requireUser(returnTo: string): Promise<User> {
  const lookup = await findSession();
  if (lookup.state === "active") return lookup.session.user;
  redirect(loginRoute({ next: returnTo, reason: lookup.state === "expired" ? "expired" : undefined }));
}
