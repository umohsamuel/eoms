import type { MetadataRoute } from "next";
import { HOME_ROUTE } from "@/constants/routes";
import { SITE, SITE_COLORS } from "@/constants/site";

/** Lets people install the app on a phone or computer. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE.title,
    short_name: SITE.name,
    description: SITE.description,
    start_url: HOME_ROUTE,
    display: "standalone",
    background_color: SITE_COLORS.board,
    theme_color: SITE_COLORS.groundDark,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
