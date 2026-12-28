export const REQUEST_STATUSES = ["pending", "accepted", "completed", "cancelled"] as const;

export const REQUEST_STATUS_LABELS: Record<(typeof REQUEST_STATUSES)[number], string> = {
  pending: "Pending",
  accepted: "Accepted",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const REQUEST_SORT_FIELDS = [
  "id",
  "customer",
  "provider",
  "status",
  "createdAt",
  "updatedAt",
] as const;

export const PAGE_SIZES = [10, 20, 50] as const;
