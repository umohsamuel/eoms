import clsx from "clsx";
import type { CSSProperties, ReactNode } from "react";

type SkeletonProps = { className?: string; index?: number; style?: CSSProperties };

export function Skeleton({ className, index = 0, style }: SkeletonProps) {
  return (
    <span
      aria-hidden
      className={clsx("skeleton block", className)}
      style={{ "--i": index, ...style } as CSSProperties}
    />
  );
}

type LoadingProps = { label: string; className?: string; children: ReactNode };

export function Loading({ label, className, children }: LoadingProps) {
  return (
    <div role="status" className={clsx("loading", className)}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
