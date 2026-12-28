import "server-only";
import type { Route } from "next";
import { env } from "./env";

/** The full address of a page or file, for readers outside the app. */
export const absoluteUrl = (path: Route | `/${string}.${string}`) => new URL(path, env.siteUrl).href;
