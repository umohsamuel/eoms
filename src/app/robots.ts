import type { MetadataRoute } from "next";
import { PRIVATE_ROUTES } from "@/constants/pages";
import { ROUTES } from "@/constants/routes";
import { absoluteUrl } from "@/server/absolute-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ROUTES.root, disallow: ["/api/", ...PRIVATE_ROUTES] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
