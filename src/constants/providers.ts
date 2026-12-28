export const PROVIDER_STATUSES = ["available", "busy", "offline"] as const;

export const PROVIDER_STATUS_LABELS: Record<(typeof PROVIDER_STATUSES)[number], string> = {
  available: "Available",
  busy: "Busy",
  offline: "Offline",
};

/** What a busy courier does, in this order. */
export const JOB_STAGES = ["to_pickup", "at_pickup", "to_destination", "at_destination"] as const;

/** Worded to stand between a name and a place: "Nadia is picking up at Holborn". */
export const JOB_STAGE_ACTIVITIES: Record<(typeof JOB_STAGES)[number], string> = {
  to_pickup: "going to pick up at",
  at_pickup: "picking up at",
  to_destination: "delivering to",
  at_destination: "handing over at",
};
