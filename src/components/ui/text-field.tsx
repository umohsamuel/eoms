import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";

type Props = ComponentProps<"input"> & { label: string; trailing?: ReactNode };

export function TextField({ label, trailing, ...input }: Props) {
  return (
    <div className="relative">
      <label className="block font-medium">
        {label}
        <input required className={clsx("field", trailing && "pr-14")} {...input} />
      </label>
      {trailing && <div className="absolute right-1.5 bottom-1.5">{trailing}</div>}
    </div>
  );
}
