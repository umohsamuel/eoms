import clsx from "clsx";
import { useId, type ReactNode } from "react";

type Props = { title: string; aside?: ReactNode; className?: string; children: ReactNode };

/** A titled block of a page. The title also names the region for screen readers. */
export function Panel({ title, aside, className, children }: Props) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={clsx("panel p-6 sm:p-7", className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <h2 id={id} className="title">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}
