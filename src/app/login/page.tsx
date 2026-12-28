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
    <div className="grid min-h-dvh gap-3 p-3 lg:grid-cols-[minmax(26rem,5fr)_7fr]">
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
      <main className="flex flex-col px-3 py-6 max-lg:order-last sm:px-10 lg:px-12 lg:py-10">
        <Wordmark className="h-7 w-fit max-lg:hidden" />
        <div className="my-auto w-full max-w-md py-6 max-lg:mx-auto">
          <h1 className="display text-[clamp(2.75rem,5vw,4.5rem)]">
            <Words text="Sign in" />
          </h1>
          <div className="rise" style={{ "--i": 3 } as CSSProperties}>
            <p className="mt-3 text-pretty text-soft sm:mt-4 sm:text-lg">{SITE.description}</p>
            <LoginForm returnTo={returnTo} sessionExpired={params.reason === "expired"} />
          </div>
        </div>
        <p className="text-sm text-soft">
          Test accounts are in the README. Map data ©{" "}
          <a
            href="https://www.openstreetmap.org/copyright"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            OpenStreetMap contributors
          </a>
          , OpenMapTiles and OpenFreeMap.
        </p>
      </main>
      <aside className="board relative flex min-h-56 flex-col justify-between overflow-hidden rounded-panel p-6 sm:p-9 lg:min-h-0">
        <LoginWall />
        <Wordmark className="pointer-events-none relative h-6 w-fit lg:hidden" />
        <p className="display corner-label pointer-events-none bottom-0 left-0 rounded-tr-panel text-[clamp(1.75rem,4.6vw,4.75rem)]">
          London, live.
        </p>
      </aside>
    </div>
  );
}
