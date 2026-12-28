import clsx from "clsx";
import type { ProviderStatus } from "@/lib/contracts";

function initials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);
}

/**
 * A provider on a map. Its fill says what they are doing, in the same terms as
 * the glyphs. The initials are drawn by CSS because they are a symbol, not text
 * to read out: whatever holds the pin gives the full name.
 */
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
