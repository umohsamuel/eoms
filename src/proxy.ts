import { NextResponse, type NextRequest } from "next/server";
import { PRIVATE_ROUTES } from "@/constants/pages";
import { loginRoute, ROUTES } from "@/constants/routes";
import { SESSION_COOKIE } from "@/constants/session";

/**
 * Sends visitors without a session to the sign-in page before anything renders, with a
 * redirect that browsers, search engines and link previews all follow. It only looks for
 * the cookie: `requireUser` and `withSession` decide whether the session still counts.
 */
export function proxy({ cookies, nextUrl }: NextRequest) {
  const { pathname, search } = nextUrl;
  const isPrivate = PRIVATE_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
  if (cookies.has(SESSION_COOKIE) || !(isPrivate || pathname === ROUTES.root)) {
    return NextResponse.next();
  }
  const next = isPrivate ? `${pathname}${search}` : undefined;
  return NextResponse.redirect(new URL(loginRoute({ next }), nextUrl));
}

export const config = {
  // Everything except the API, Next.js itself, and files.
  matcher: "/((?!api/|_next/|.*\\.).*)",
};
