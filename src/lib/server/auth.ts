import "server-only";
import type { z } from "zod";
import type { signupSchema } from "../validation";
import { hashPassword, newToken, sha256, verifyPassword } from "./crypto";
import { ensure, sql } from "./db";
import { siteUrl } from "./http";
import { sendMail } from "./mail";
import { resetEmail, verifyEmail } from "./mail-templates";
import { HttpError, createSession, destroyAllSessions } from "./session";
import { EmailTaken, createUser, findUserByEmail, getPasswordHash, getUser, markEmailVerified, setPassword, type User } from "./users";

// Verifying against this keeps sign-in timing the same whether or not the email exists.
const DUMMY_HASH = "scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$" + "A".repeat(86) + "==";

export async function signUp(d: z.infer<typeof signupSchema>): Promise<User> {
  const passwordHash = await hashPassword(d.password);
  let user: User;
  try {
    user = await createUser({ ...d, passwordHash });
  } catch (e) {
    if (e instanceof EmailTaken) throw new HttpError(409, "email_taken");
    throw e;
  }
  await createSession(user.id);
  await sendVerification(user);
  return user;
}

export async function signIn(email: string, password: string): Promise<User> {
  const u = await findUserByEmail(email);
  const ok = await verifyPassword(password, u?.passwordHash ?? DUMMY_HASH);
  if (!u || !ok) throw new HttpError(401, "invalid_credentials");
  await createSession(u.id);
  const { passwordHash: _omit, ...user } = u;
  void _omit;
  return user;
}

export async function sendVerification(user: User) {
  if (user.emailVerified) return "skipped" as const;
  await ensure();
  const token = newToken();
  await sql()`INSERT INTO erx3_email_tokens (token_hash, user_id, expires_at) VALUES (${sha256(token)}, ${user.id}, now() + interval '24 hours')`;
  return sendMail(user.email, verifyEmail({ name: user.fullName, url: `${siteUrl()}/verify/${token}` }));
}

export async function verifyEmailToken(token: string): Promise<boolean> {
  await ensure();
  const rows = (await sql()`DELETE FROM erx3_email_tokens WHERE token_hash = ${sha256(token)} RETURNING user_id, expires_at`) as {
    user_id: string;
    expires_at: string;
  }[];
  if (!rows.length || new Date(rows[0].expires_at) < new Date()) return false;
  await markEmailVerified(rows[0].user_id);
  return true;
}

/** Creates a single-use reset link. Used by the forgot-password flow and by admins. */
export async function createResetLink(userId: string, minutes: number): Promise<string> {
  await ensure();
  const token = newToken();
  await sql()`INSERT INTO erx3_password_resets (token_hash, user_id, expires_at) VALUES (${sha256(token)}, ${userId}, now() + make_interval(mins => ${minutes}))`;
  return `${siteUrl()}/reset/${token}`;
}

export async function requestReset(email: string) {
  const u = await findUserByEmail(email);
  if (!u) return; // same response either way
  const url = await createResetLink(u.id, 60);
  await sendMail(u.email, resetEmail({ name: u.fullName, url }));
}

export async function resetPassword(token: string, password: string) {
  await ensure();
  const rows = (await sql()`UPDATE erx3_password_resets SET used_at = now()
    WHERE token_hash = ${sha256(token)} AND used_at IS NULL AND expires_at > now() RETURNING user_id`) as { user_id: string }[];
  if (!rows.length) throw new HttpError(400, "invalid_token");
  const userId = rows[0].user_id;
  await setPassword(userId, await hashPassword(password));
  await destroyAllSessions(userId);
  await sql()`UPDATE erx3_password_resets SET used_at = now() WHERE user_id = ${userId} AND used_at IS NULL`;
  await createSession(userId);
}

export async function changePassword(userId: string, current: string, next: string) {
  const hash = await getPasswordHash(userId);
  if (!hash || !(await verifyPassword(current, hash))) throw new HttpError(400, "wrong_password");
  await setPassword(userId, await hashPassword(next));
  await destroyAllSessions(userId);
  await sql()`UPDATE erx3_password_resets SET used_at = now() WHERE user_id = ${userId} AND used_at IS NULL`;
  await createSession(userId);
}

export { getUser };
