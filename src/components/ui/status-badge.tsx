import clsx from "clsx";
import { Ban, CircleCheck, CircleDashed, CircleOff, Clock, Truck, type LucideIcon } from "lucide-react";
import type { ProviderStatus, RequestStatus } from "@/lib/contracts";

type Appearance = { label: string; icon: LucideIcon; className: string };

export const REQUEST_STATUS_APPEARANCE: Record<RequestStatus, Appearance> = {
  pending: { label: "Pending", icon: Clock, className: "bg-pending-soft text-pending" },
  accepted: { label: "Accepted", icon: Truck, className: "bg-accepted-soft text-accepted" },
  completed: { label: "Completed", icon: CircleCheck, className: "bg-completed-soft text-completed" },
  cancelled: { label: "Cancelled", icon: Ban, className: "bg-cancelled-soft text-cancelled" },
};

const PROVIDER_STATUS_APPEARANCE: Record<ProviderStatus, Appearance> = {
  available: { label: "Available", icon: CircleDashed, className: "bg-completed-soft text-completed" },
  busy: { label: "Busy", icon: Truck, className: "bg-accepted-soft text-accepted" },
  offline: { label: "Offline", icon: CircleOff, className: "bg-cancelled-soft text-cancelled" },
};

function Badge({ label, icon: Icon, className }: Appearance) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap",
        className,
      )}
    >
      <Icon aria-hidden className="size-3.5" />
      {label}
    </span>
  );
}

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  return <Badge {...REQUEST_STATUS_APPEARANCE[status]} />;
}

export function ProviderStatusBadge({ status }: { status: ProviderStatus }) {
  return <Badge {...PROVIDER_STATUS_APPEARANCE[status]} />;
}
