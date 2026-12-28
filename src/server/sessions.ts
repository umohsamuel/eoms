import { randomBytes } from "node:crypto";
import type { User } from "@/lib/contracts";

export const SESSION_COOKIE = "ops_session";
const DEFAULT_TTL_SECONDS = 30 * 60;
const KEEP_EXPIRED_MS = 60 * 60 * 1000;

export type Session = { id: string; user: User; expiresAt: number };
export type SessionLookup =
  | { state: "active"; session: Session }
  | { state: "expired" }
  | { state: "missing" };

/** Server-side sessions. The browser only ever holds an opaque random ID. */
export class SessionStore {
  private sessions = new Map<string, Session>();

  constructor(
    private readonly ttlSeconds = readTtl(),
    private readonly now: () => number = Date.now,
  ) {}

  create(user: User): Session {
    this.purge();
    const session = {
      id: randomBytes(32).toString("base64url"),
      user,
      expiresAt: this.now() + this.ttlSeconds * 1000,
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

function readTtl(): number {
  const value = Number(process.env.SESSION_TTL_SECONDS);
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_TTL_SECONDS;
}
