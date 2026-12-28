import { randomBytes } from "node:crypto";
import { HOUR, SECOND } from "@/constants/time";
import type { SessionInfo, User } from "@/types/auth";
import { env } from "./env";

export const SESSION_COOKIE = "ops_session";
const KEEP_EXPIRED_MS = HOUR;

export type Session = { id: string; user: User; expiresAt: number };
export type SessionLookup =
  | { state: "active"; session: Session }
  | { state: "expired" }
  | { state: "missing" };

export class SessionStore {
  private sessions = new Map<string, Session>();

  constructor(
    private readonly ttlSeconds = env.sessionTtlSeconds,
    private readonly now: () => number = Date.now,
  ) {}

  create(user: User): Session {
    this.purge();
    const session = {
      id: randomBytes(32).toString("base64url"),
      user,
      expiresAt: this.now() + this.ttlSeconds * SECOND,
    };
    this.sessions.set(session.id, session);
    return session;
  }

  find(id: string | undefined): SessionLookup {
    const session = id ? this.sessions.get(id) : undefined;
    if (!session) return { state: "missing" };
    if (session.expiresAt <= this.now()) return { state: "expired" };
    return { state: "active", session };
  }

  destroy(id: string | undefined): void {
    if (id) this.sessions.delete(id);
  }

  expireAll(): void {
    for (const session of this.sessions.values()) session.expiresAt = this.now();
  }

  /** Expired sessions are kept briefly so the API can say "expired" rather than "signed out". */
  private purge(): void {
    for (const [id, session] of this.sessions) {
      if (session.expiresAt < this.now() - KEEP_EXPIRED_MS) this.sessions.delete(id);
    }
  }
}

export const toSessionInfo = ({ user, expiresAt }: Session): SessionInfo => ({
  user,
  expiresAt: new Date(expiresAt).toISOString(),
});
