import type { Route } from "next";
import { HOME_ROUTE, loginRoute, ROUTES } from "@/constants/routes";

/** Accepts only paths on this site, so `?next=` cannot send people elsewhere. */
export function safeReturnPath(value: string | null | undefined): Route {
  if (!value || !value.startsWith("/")) return HOME_ROUTE;
  const base = "http://internal.invalid";
  if (!URL.canParse(value, base)) return HOME_ROUTE;
  const url = new URL(value, base);
  if (url.origin !== base || url.pathname.startsWith(ROUTES.login)) return HOME_ROUTE;
  return `${url.pathname}${url.search}` as Route;
}

let leaving = false;

/** A full page load on purpose: it drops every cached response of the old session. */
export function goToLogin(reason?: "expired"): void {
  if (leaving || window.location.pathname === ROUTES.login) return;
  leaving = true;
  const { pathname, search } = window.location;
  window.location.assign(loginRoute(reason && { reason, next: `${pathname}${search}` }));
}
