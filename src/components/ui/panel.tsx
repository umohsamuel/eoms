import clsx from "clsx";
import { useId, type ReactNode } from "react";

type Props = {
  title: string;
  /** A line under the title that says what the panel shows. */
  note?: ReactNode;
  /** A control or link at the end of the title row. */
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** A titled block of a page. The title also names the region for screen readers. */
export function Panel({ title, note, aside, className, children }: Props) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={clsx("panel p-6 sm:p-7", className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex-[1_1_12rem]">
          <h2 id={id} className="title">
            {title}
          </h2>
          {note && <div className="mt-1 text-soft">{note}</div>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}
