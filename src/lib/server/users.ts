import "server-only";
import { randomUUID } from "node:crypto";
import type { Role, UserType } from "../domain";
import type { Area, Emirate } from "../types";
import { ensure, iso, sql } from "./db";
import { roleWithPartner } from "../partners";
import { effectiveRole, roleFor } from "./roles";

export interface User {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  userType: UserType;
  emirate: Emirate;
  area: Area;
  role: Role;
  emailVerified: boolean;
  createdAt: string;
}

export class EmailTaken extends Error {
  constructor() {
    super("email_taken");
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function rowToUser(r: any): User {
  // Configuration wins over the stored role so access can be revoked by removing an address,
  // and it applies only to verified addresses so nobody can claim a configured address by signing up first.
  const configured = roleWithPartner(effectiveRole(r.email, Boolean(r.email_verified)), r.partner_status ?? null);
  return {
    id: r.id,
    fullName: r.full_name,
    email: r.email,
    mobile: r.mobile,
    userType: r.user_type,
    emirate: r.emirate,
    area: r.area,
    role: configured,
    emailVerified: Boolean(r.email_verified),
    createdAt: iso(r.created_at),
  };
}

export interface NewUser {
  fullName: string;
  email: string;
  mobile: string;
  passwordHash: string;
  userType: UserType;
  emirate: Emirate;
  area: Area;
}

export async function createUser(u: NewUser): Promise<User> {
  await ensure();
  const id = randomUUID();
  const email = u.email.trim().toLowerCase();
  const rows = (await sql()`INSERT INTO erx3_users (id, full_name, email, mobile, password_hash, user_type, emirate, area, role)
    VALUES (${id}, ${u.fullName.trim()}, ${email}, ${u.mobile.trim()}, ${u.passwordHash}, ${u.userType}, ${u.emirate}, ${u.area}, ${roleFor(email)})
    ON CONFLICT (email) DO NOTHING RETURNING *`) as any[];
  if (!rows.length) throw new EmailTaken();
  return rowToUser(rows[0]);
}

export async function findUserByEmail(email: string): Promise<(User & { passwordHash: string }) | null> {
  await ensure();
  const rows = (await sql()`SELECT u.*, (SELECT p.status FROM erx3_partners p WHERE p.contact_user_id = u.id) AS partner_status FROM erx3_users u WHERE u.email = ${email.trim().toLowerCase()}`) as any[];
  return rows.length ? { ...rowToUser(rows[0]), passwordHash: rows[0].password_hash } : null;
}

export async function getUser(id: string): Promise<User | null> {
  await ensure();
  const rows = (await sql()`SELECT u.*, (SELECT p.status FROM erx3_partners p WHERE p.contact_user_id = u.id) AS partner_status FROM erx3_users u WHERE u.id = ${id}`) as any[];
  return rows.length ? rowToUser(rows[0]) : null;
}

export async function getPasswordHash(id: string): Promise<string | null> {
  const rows = (await sql()`SELECT password_hash FROM erx3_users WHERE id = ${id}`) as any[];
  return rows[0]?.password_hash ?? null;
}

export async function updateProfile(
  id: string,
  p: { fullName: string; mobile: string; userType: UserType; emirate: Emirate; area: Area },
): Promise<User | null> {
  const rows = (await sql()`UPDATE erx3_users SET full_name = ${p.fullName.trim()}, mobile = ${p.mobile.trim()}, user_type = ${p.userType},
    emirate = ${p.emirate}, area = ${p.area}, updated_at = now() WHERE id = ${id} RETURNING id`) as any[];
  return rows.length ? getUser(id) : null;
}

export async function setPassword(id: string, hash: string) {
  await sql()`UPDATE erx3_users SET password_hash = ${hash}, updated_at = now() WHERE id = ${id}`;
}

export async function markEmailVerified(id: string) {
  await sql()`UPDATE erx3_users SET email_verified = true, updated_at = now() WHERE id = ${id}`;
}

export async function listUsers(): Promise<(User & { items: number })[]> {
  await ensure();
  const rows = (await sql()`SELECT u.*, (SELECT p.status FROM erx3_partners p WHERE p.contact_user_id = u.id) AS partner_status, (SELECT count(*)::int FROM erx3_items i WHERE i.user_id = u.id) AS items
    FROM erx3_users u ORDER BY u.created_at DESC LIMIT 1000`) as any[];
  return rows.map((r) => ({ ...rowToUser(r), items: r.items }));
}

export async function adminUserIds(): Promise<string[]> {
  await ensure();
  const rows = (await sql()`SELECT id, email, email_verified FROM erx3_users`) as any[];
  return rows.filter((r) => effectiveRole(r.email, Boolean(r.email_verified)) === "admin").map((r) => r.id);
}
