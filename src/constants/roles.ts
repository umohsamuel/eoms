export const ROLES = ["admin", "viewer"] as const;

export const ROLE_LABELS: Record<(typeof ROLES)[number], string> = {
  admin: "Operations Admin",
  viewer: "Read-only Viewer",
};
