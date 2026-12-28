import "server-only";
import { scryptSync, timingSafeEqual } from "node:crypto";
import type { User } from "@/types/auth";

type SeededUser = User & { passwordHash: string };

/** Local test accounts only. The matching test passwords are listed in the README. */
const USERS: SeededUser[] = [
  {
    id: "usr-admin",
    name: "Avery Stone",
    email: "admin@example.test",
    role: "admin",
    passwordHash:
      "82d61c19585ab394d1cf1e0ee1b7681f:b9e4b99b939d00127d95149932746f32e3467644f72e109e528b79344fb71827",
  },
  {
    id: "usr-viewer",
    name: "Robin Vale",
    email: "viewer@example.test",
    role: "viewer",
    passwordHash:
      "4ee2a93f504847b9525295c70f82b594:bd427c05971aa09c8c8a78ca51a578baea99d53c621d420411c106e6c7d2b3bc",
  },
];

/** Whoever cancelled the requests of the mock data. */
export const SEED_ADMIN_NAME = USERS[0].name;

export function verifyCredentials(email: string, password: string): User | null {
  const user = USERS.find((candidate) => candidate.email === email.trim().toLowerCase());
  // Hash even for unknown emails, so response time does not reveal which accounts exist.
  const [salt, expected] = (user ?? USERS[0]).passwordHash.split(":");
  const matches = timingSafeEqual(scryptSync(password, salt, 32), Buffer.from(expected, "hex"));
  if (!user || !matches) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}
