import clsx from "clsx";
import type { ProviderStatus } from "@/types/providers";

function initials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);
}

export function CourierPin({
  name,
  status,
  stale = false,
  selected = false,
  className,
}: {
  name: string;
  status: ProviderStatus;
  stale?: boolean;
  selected?: boolean;
  className?: string;
}) {
  return (
    <span
      className={clsx("courier-pin", className)}
      data-status={status}
      data-stale={stale || undefined}
      data-selected={selected || undefined}
      data-initials={initials(name)}
    />
  );
}
