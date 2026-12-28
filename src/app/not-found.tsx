import type { Metadata } from "next";
import Link from "next/link";
import { Brushable } from "@/components/dots/brushable";
import { DotText } from "@/components/dots/dot-text";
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
        <Link href={HOME_ROUTE} className="button mt-8" data-variant="primary">
          <span aria-hidden className="button-disc" />
          Go to the overview
        </Link>
      </div>
    </main>
  );
}
