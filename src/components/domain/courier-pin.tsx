import clsx from "clsx";
import { initials } from "@/lib/format";
import type { ProviderStatus } from "@/types/providers";

type Props = {
  name: string;
  status: ProviderStatus;
  stale?: boolean;
  selected?: boolean;
  className?: string;
};

export function CourierPin({ name, status, stale = false, selected = false, className }: Props) {
  return (
    <span
      className={clsx("courier-pin", className)}
      data-status={status}
      data-stale={(stale && status !== "offline") || undefined}
      data-selected={selected || undefined}
      data-initials={initials(name)}
    />
  );
}
