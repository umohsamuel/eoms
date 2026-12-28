import type { MetadataRoute } from "next";
import { PUBLIC_ROUTES } from "@/constants/routes";
import { absoluteUrl } from "@/server/absolute-url";

/** Only what a search engine can open. Everything else needs an account. */
export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_ROUTES.map((route) => ({ url: absoluteUrl(route) }));
}
