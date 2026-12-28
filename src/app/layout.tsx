import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { QueryProvider } from "@/components/query-provider";
import "./globals.css";

const mona = localFont({
  src: "./fonts/mona-sans.woff2",
  variable: "--font-mona",
  weight: "200 900",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
});

export const metadata: Metadata = {
  title: { default: "EOMS", template: "%s · EOMS" },
  description: "Monitor service requests and provider locations.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e6ece4" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1411" },
  ],
};

/** Applies saved choices before the first paint, so nothing flashes or jumps. */
const restoreChoices = `try{
var root=document.documentElement,theme=localStorage.getItem("theme"),rail=localStorage.getItem("rail");
if(theme==="light"||theme==="dark")root.dataset.theme=theme;
if(rail==="wide"||rail==="narrow")root.dataset.rail=rail;
if(!sessionStorage.getItem("booted"))root.dataset.boot="";
}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${mona.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: restoreChoices }} />
      </head>
      <body className="min-h-dvh">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
