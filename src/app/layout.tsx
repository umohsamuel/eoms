import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { ROUTES } from "@/constants/routes";
import { SITE, SITE_COLORS } from "@/constants/site";
import { restoreChoicesScript } from "@/lib/storage";
import { env } from "@/server/env";
import "./globals.css";
import { QueryProvider } from "./query-provider";

const mona = localFont({
  src: "./fonts/mona-sans.woff2",
  variable: "--font-mona",
  weight: "200 900",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
});

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  applicationName: SITE.name,
  title: { default: SITE.title, template: `%s · ${SITE.name}` },
  description: SITE.description,
  openGraph: {
    type: "website",
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.description,
    // Shared links end up here, because every other page needs an account.
    url: ROUTES.login,
    locale: SITE.locale,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: SITE_COLORS.groundLight },
    { media: "(prefers-color-scheme: dark)", color: SITE_COLORS.groundDark },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${mona.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: restoreChoicesScript }} />
      </head>
      <body className="min-h-dvh">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
