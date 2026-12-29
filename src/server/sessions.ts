import { createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { SECOND } from "@/constants/time";
import type { SessionInfo, User } from "@/types/auth";
import { env } from "./env";

export type Session = { id: string; user: User; createdAt: number; expiresAt: number };
export type SessionLookup =
  | { state: "active"; session: Session }
  | { state: "expired" }
  | { state: "missing" };

/**
 * The cookie carries the whole session, signed, so that every copy of the server accepts
 * it. Hosts such as Vercel run several copies, and they share no memory.
 */
export class Sessions {
  private ended = new Map<string, number>();
  private expiredUntil = 0;

  constructor(
    // A random secret is enough for a single server. Restarting it signs everyone out.
    private readonly secret = env.sessionSecret ?? randomBytes(32).toString("base64url"),
    private readonly ttlSeconds = env.sessionTtlSeconds,
    private readonly now: () => number = Date.now,
  ) {}

  /** Returns the value for the cookie. */
  create(user: User): { token: string; session: Session } {
    const createdAt = this.now();
    const expiresAt = createdAt + this.ttlSeconds * SECOND;
    const session = { id: randomUUID(), user, createdAt, expiresAt };
    const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
    return { token: `${payload}.${this.sign(payload).toString("base64url")}`, session };
  }

  find(token: string | undefined): SessionLookup {
    const session = token ? this.read(token) : null;
    if (!session || this.ended.has(session.id)) return { state: "missing" };
    return this.isActive(session) ? { state: "active", session } : { state: "expired" };
  }

  isActive({ id, createdAt, expiresAt }: Session): boolean {
    return expiresAt > this.now() && createdAt > this.expiredUntil && !this.ended.has(id);
  }

  /** Only this copy of the server knows. Everywhere else the session lasts until it expires. */
  end(token: string | undefined): void {
    for (const [id, expiresAt] of this.ended) {
      if (expiresAt <= this.now()) this.ended.delete(id);
    }
    const session = token ? this.read(token) : null;
    if (session) this.ended.set(session.id, session.expiresAt);
  }

  expireAll(): void {
    this.expiredUntil = this.now();
  }

  private read(token: string): Session | null {
    const [payload, signature, ...rest] = token.split(".");
    if (!payload || !signature || rest.length > 0) return null;
    const given = Buffer.from(signature, "base64url");
    const expected = this.sign(payload);
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
    return JSON.parse(Buffer.from(payload, "base64url").toString()) as Session;
  }

  private sign(payload: string): Buffer {
    return createHmac("sha256", this.secret).update(payload).digest();
  }
}

export const toSessionInfo = ({ user, expiresAt }: Session): SessionInfo => ({
  user,
  expiresAt: new Date(expiresAt).toISOString(),
});
