import clsx from "clsx";
import type { ReactNode } from "react";

type Props = {
  tone: "attention" | "info";
  role?: "alert" | "status";
  className?: string;
  children: ReactNode;
};

export function Notice({ tone, role, className, children }: Props) {
  return (
    <div
      role={role}
      className={clsx(
        "rounded-inner px-5 py-3.5 font-medium",
        tone === "attention" ? "rise block-tangerine" : "block-lilac",
        className,
      )}
    >
      {children}
    </div>
  );
}
