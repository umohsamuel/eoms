import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

/** The label stands before it, as in "Rows 10". */
export function Select({ label, ...props }: ComponentProps<"select"> & { label: string }) {
  return (
    <label className="flex items-center gap-2 text-soft">
      {label}
      <span className="relative text-ink">
        <select
          className="h-control appearance-none rounded-full bg-panel outlined pr-12 pl-4 font-medium"
          {...props}
        />
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2"
        />
      </span>
    </label>
  );
}
