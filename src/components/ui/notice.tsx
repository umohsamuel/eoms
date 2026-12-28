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
        "rounded-inner px-4 py-3 font-medium",
        tone === "attention" ? "rise block-attention" : "bg-well",
        className,
      )}
    >
      {children}
    </div>
  );
}
