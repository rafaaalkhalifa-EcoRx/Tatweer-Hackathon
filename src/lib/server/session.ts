import "server-only";
import { cookies } from "next/headers";
import type { Role } from "../domain";
import { newToken, sha256 } from "./crypto";
import { ensure, sql } from "./db";
import { getUser, type User } from "./users";

export const SESSION_COOKIE = "erx_session";
const MAX_AGE = 60 * 60 * 24 * 30;

export async function createSession(userId: string) {
  await ensure();
  const token = newToken();
  await sql()`INSERT INTO erx3_sessions (id, user_id, expires_at) VALUES (${sha256(token)}, ${userId}, now() + interval '30 days')`;
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  await ensure();
  const rows = (await sql()`SELECT user_id FROM erx3_sessions WHERE id = ${sha256(token)} AND expires_at > now()`) as any[];
  if (!rows.length) return null;
  return getUser(rows[0].user_id);
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await sql()`DELETE FROM erx3_sessions WHERE id = ${sha256(token)}`;
  jar.delete(SESSION_COOKIE);
}

/** Ends every session of a user, e.g. after a password reset. */
export async function destroyAllSessions(userId: string) {
  await sql()`DELETE FROM erx3_sessions WHERE user_id = ${userId}`;
}

export class HttpError extends Error {
  constructor(public status: number, public code: string) {
    super(code);
  }
}

export async function requireUser(): Promise<User> {
  const u = await currentUser();
  if (!u) throw new HttpError(401, "unauthorized");
  return u;
}

export async function requireRole(...roles: Role[]): Promise<User> {
  const u = await requireUser();
  if (!roles.includes(u.role)) throw new HttpError(403, "forbidden");
  return u;
}
