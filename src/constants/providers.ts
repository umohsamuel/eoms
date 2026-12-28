export const PROVIDER_STATUSES = ["available", "busy", "offline"] as const;

export const PROVIDER_STATUS_LABELS: Record<(typeof PROVIDER_STATUSES)[number], string> = {
  available: "Available",
  busy: "Busy",
  offline: "Offline",
};
