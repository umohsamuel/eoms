import type { Metadata } from "next";
import { Brushable } from "@/components/brand/brushable";
import { DotText } from "@/components/brand/dot-text";
import { ButtonLink } from "@/components/ui/button";
import { HOME_ROUTE } from "@/constants/routes";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="board m-3 flex min-h-[calc(100dvh-1.5rem)] flex-col justify-between rounded-panel p-7 sm:p-12">
      <Brushable>
        <DotText text="404" className="w-full max-w-4xl" />
      </Brushable>
      <div className="mt-12">
        <h1 className="display text-[clamp(2rem,5vw,4rem)]">Page not found</h1>
        <p className="mt-4 text-lg text-soft">
          The address may be mistyped, or the page may have moved.
        </p>
        <ButtonLink href={HOME_ROUTE} className="mt-8">
          Go to the overview
        </ButtonLink>
      </div>
    </main>
  );
}
