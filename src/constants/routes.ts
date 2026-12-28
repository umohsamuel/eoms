import type { Route } from "next";
import type { RequestListQuery } from "@/types/requests";

/** Every page of the app. `typedRoutes` checks each one against the files in `src/app`. */
export const ROUTES = {
  root: "/",
  login: "/login",
  overview: "/dashboard",
  requests: "/requests",
  live: "/live",
  providers: "/providers",
} as const satisfies Record<string, Route>;

/** Where people land after signing in. */
export const HOME_ROUTE = ROUTES.overview;

export const PROTECTED_ROUTES = [
  ROUTES.overview,
  ROUTES.requests,
  ROUTES.live,
  ROUTES.providers,
] as const;

export const requestRoute = (id: string) =>
  `${ROUTES.requests}/${encodeURIComponent(id)}` as Route;

export const requestsRoute = (filters: Partial<RequestListQuery>): Route =>
  withParams(ROUTES.requests, filters);

/** The live map with one provider selected. */
export const liveProviderRoute = (id: string): Route => withParams(ROUTES.live, { provider: id });

type LoginParams = { next?: string; reason?: "expired" };

export const loginRoute = (params: LoginParams = {}): Route => withParams(ROUTES.login, params);

export function withParams(path: Route, values: Record<string, string | number | undefined>): Route {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) params.set(key, String(value));
  }
  return (params.size > 0 ? `${path}?${params}` : path) as Route;
}
