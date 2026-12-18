import "server-only";
import type { Role } from "../domain";

type Env = { ADMIN_EMAILS?: string; DEMO_REVIEWER_EMAIL?: string; [k: string]: string | undefined };

const list = (v?: string) =>
  (v ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

/** Roles come from configuration, so access can be granted or revoked without touching the database. */
export function roleFor(email: string, env: Env = process.env): Role {
  const e = email.trim().toLowerCase();
  if (list(env.ADMIN_EMAILS).includes(e)) return "admin";
  if (list(env.DEMO_REVIEWER_EMAIL).includes(e)) return "reviewer_demo";
  return "user";
}

/** A configured role applies only once the account has proved it controls that address. */
export function effectiveRole(email: string, verified: boolean, env: Env = process.env): Role {
  return verified ? roleFor(email, env) : "user";
}
