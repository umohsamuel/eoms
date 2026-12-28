import type { Series } from "@/components/charts/swatch";
import { REQUEST_STATUS_LABELS } from "@/constants/requests";
import type { RequestStatus } from "@/types/requests";

const STATUS_COLORS: Record<RequestStatus, string> = {
  pending: "var(--tangerine)",
  accepted: "var(--lilac)",
  completed: "var(--green)",
  cancelled: "var(--edge)",
};

/** How a status looks in every chart. Cancelled is hollow, like its icon. */
export const statusSeries = (
  status: RequestStatus,
  label = REQUEST_STATUS_LABELS[status],
): Series => ({ label, color: STATUS_COLORS[status], hollow: status === "cancelled" });
