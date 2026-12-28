import clsx from "clsx";
import { Brushable } from "@/components/dots/brushable";
import { DotText } from "@/components/dots/dot-text";
import { Button } from "./button";

/** Takes the place of a page that threw an error. */
export function Crash({ onRetry, className }: { onRetry: () => void; className?: string }) {
  return (
    <div
      className={clsx(
        "block-tangerine flex flex-col justify-between rounded-panel p-7 sm:p-12",
        "[--unlit:color-mix(in_srgb,currentColor_11%,transparent)]",
        className,
      )}
    >
      <Brushable>
        <DotText text="500" className="w-full max-w-4xl" />
      </Brushable>
      <div className="mt-12">
        <h1 className="display text-[clamp(2rem,5vw,4rem)]">This page stopped working</h1>
        <p className="mt-4 text-lg">
          Try again. If it keeps happening, reload the browser tab.
        </p>
        <Button className="mt-8" onClick={onRetry}>
          Try again
        </Button>
      </div>
    </div>
  );
}
