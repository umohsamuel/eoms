import clsx from "clsx";
import type { ComponentProps } from "react";

type ButtonProps = ComponentProps<"button"> & {
  variant?: "primary" | "secondary" | "quiet";
};

export function Button({
  variant = "primary",
  type = "button",
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button type={type} data-variant={variant} className={clsx("button", className)} {...props}>
      {variant === "primary" && <span aria-hidden className="button-disc" />}
      {children}
    </button>
  );
}
