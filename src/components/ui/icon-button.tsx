import clsx from "clsx";
import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<"button">, "type" | "aria-label"> & { label: string };

/** A round button with only an icon, so it needs a label for screen readers and the tooltip. */
export function IconButton({ label, className, children, ...props }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={clsx("icon-button", className)}
      {...props}
    >
      {children}
    </button>
  );
}
