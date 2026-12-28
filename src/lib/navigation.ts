export const HOME_PATH = "/dashboard";

/** Accepts only paths on this site, so `?next=` cannot send people elsewhere. */
export function safeReturnPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/")) return HOME_PATH;
  const base = "http://internal.invalid";
  if (!URL.canParse(value, base)) return HOME_PATH;
  const url = new URL(value, base);
  if (url.origin !== base || url.pathname.startsWith("/login")) return HOME_PATH;
  return `${url.pathname}${url.search}`;
}

let leaving = false;

/** A full page load on purpose: it drops every cached response of the old session. */
export function goToLogin(reason?: "expired"): void {
  if (leaving || window.location.pathname === "/login") return;
  leaving = true;
  const params = new URLSearchParams();
  if (reason) {
    params.set("reason", reason);
    params.set("next", `${window.location.pathname}${window.location.search}`);
  }
  window.location.assign(params.size > 0 ? `/login?${params}` : "/login");
}
