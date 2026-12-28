import clsx from "clsx";
import type { CSSProperties, ReactNode } from "react";
import { DotText } from "@/components/dots/dot-text";
import { Button } from "./button";
import { RequestGlyph } from "./status";

type SkeletonProps = { className?: string; index?: number; style?: CSSProperties };

/** Unlit dots in the shape of the content to come. `index` staggers neighbouring pieces. */
export function Skeleton({ className, index = 0, style }: SkeletonProps) {
  return (
    <span
      aria-hidden
      className={clsx("skeleton block", className)}
      style={{ "--i": index, ...style } as CSSProperties}
    />
  );
}

/** Wraps a set of skeletons and announces the wait once. */
export function Loading({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" className={clsx("loading", className)}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

type ErrorStateProps = {
  title: string;
  message: string;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
};

export function ErrorState({ title, message, onRetry, retrying, className }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={clsx(
        "flex flex-wrap items-center gap-x-6 gap-y-4 rounded-inner bg-well p-5",
        className,
      )}
    >
      <div className="flex min-w-56 flex-1 gap-3">
        <RequestGlyph status="pending" className="mt-1" />
        <div>
          <p className="font-semibold">{title}</p>
          <p className="text-soft">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry} disabled={retrying}>
          {retrying ? "Retrying…" : "Try again"}
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-5 px-6 py-16 text-center">
      <DotText text="0" className="h-20 text-soft" />
      <p className="title">{title}</p>
      {children && <div className="text-soft">{children}</div>}
    </div>
  );
}
