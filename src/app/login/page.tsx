import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { CSSProperties } from "react";
import { Wordmark } from "@/components/brand/wordmark";
import { JsonLd } from "@/components/seo/json-ld";
import { Words } from "@/components/ui/words";
import { ROUTES } from "@/constants/routes";
import { SITE } from "@/constants/site";
import { LoginForm } from "@/features/auth/login-form";
import { LoginWall } from "@/features/auth/login-wall";
import { safeReturnPath } from "@/lib/navigation";
import { absoluteUrl } from "@/server/absolute-url";
import { getCurrentUser } from "@/server/auth";

export const metadata: Metadata = {
  title: "Sign in",
  // The address often carries where to return to. To a search engine it is one page.
  alternates: { canonical: ROUTES.login },
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const returnTo = safeReturnPath(typeof params.next === "string" ? params.next : null);
  if (await getCurrentUser()) redirect(returnTo);

  return (
    <div className="grid min-h-dvh gap-gutter p-4 lg:grid-cols-[minmax(26rem,5fr)_7fr]">
      <JsonLd
        data={{
          "@type": "WebApplication",
          name: SITE.name,
          description: SITE.description,
          url: absoluteUrl(ROUTES.login),
          applicationCategory: "BusinessApplication",
          operatingSystem: "Any",
        }}
      />
      <main className="flex flex-col px-inset py-6 max-lg:order-last lg:px-12 lg:py-8">
        <Wordmark className="h-7 w-fit max-lg:hidden" />
        <div className="my-auto w-full max-w-md py-6 max-lg:mx-auto">
          <h1 className="display text-page">
            <Words text="Sign in" />
          </h1>
          <div className="rise" style={{ "--i": 3 } as CSSProperties}>
            <p className="mt-4 text-lg text-pretty text-soft">{SITE.description}</p>
            <LoginForm returnTo={returnTo} sessionExpired={params.reason === "expired"} />
          </div>
        </div>
        <p className="text-sm text-soft">
          Test accounts are in the README. Map data ©{" "}
          <a
            href="https://www.openstreetmap.org/copyright"
            rel="noreferrer"
            className="link"
          >
            OpenStreetMap contributors
          </a>
          , OpenMapTiles and OpenFreeMap.
        </p>
      </main>
      <aside className="board relative flex min-h-56 flex-col justify-between overflow-hidden rounded-panel p-inset lg:min-h-0">
        <LoginWall />
        <Wordmark className="pointer-events-none relative h-6 w-fit lg:hidden" />
        <p className="display corner-label pointer-events-none bottom-0 left-0 rounded-tr-panel text-page">
          London, live.
        </p>
      </aside>
    </div>
  );
}
