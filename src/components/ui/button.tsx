import clsx from "clsx";
import type { Route } from "next";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "quiet";

type ButtonProps = ComponentProps<"button"> & { variant?: Variant };

export function Button({
  variant = "primary",
  type = "button",
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button type={type} data-variant={variant} className={clsx("button", className)} {...props}>
      {children}
    </button>
  );
}

type ButtonLinkProps = { href: Route; variant?: Variant; className?: string; children: ReactNode };

export function ButtonLink({ href, variant = "primary", className, children }: ButtonLinkProps) {
  return (
    <Link href={href} data-variant={variant} className={clsx("button", className)}>
      {children}
    </Link>
  );
}
