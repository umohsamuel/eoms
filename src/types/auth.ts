import type { ROLES } from "@/constants/roles";

export type Role = (typeof ROLES)[number];

export type User = { id: string; name: string; email: string; role: Role };

/** What the browser may know about the session. Its ID stays in an HttpOnly cookie. */
export type SessionInfo = { user: User; expiresAt: string };
