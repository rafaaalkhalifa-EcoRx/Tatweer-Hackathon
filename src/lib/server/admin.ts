import "server-only";
import { del, list } from "@vercel/blob";
import { medicineCategory } from "../catalog/medicines";
import type { Item, Role } from "../domain";
import { ensure, rowToItem, sql } from "./db";
import { testDataVictims } from "./test-data";

export interface AdminRow extends Item {
  photos: number;
  owner: { name: string; email: string; mobile: string; userType: string } | null;
}

const MASK = { name: "Hidden in demo", email: "hidden@demo", mobile: "Hidden", userType: "hidden" };

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function listAdminItems(viewer: { role: Role }): Promise<AdminRow[]> {
  await ensure();
  const rows = (await sql()`SELECT i.*, u.full_name AS u_name, u.email AS u_email, u.mobile AS u_mobile, u.user_type AS u_type,
      (SELECT count(*)::int FROM erx3_photos p WHERE p.item_id = i.id) AS photo_count
    FROM erx3_items i LEFT JOIN erx3_users u ON u.id = i.user_id
    ORDER BY i.created_at DESC, i.id LIMIT 3000`) as any[];
  return rows.map((r) => {
    const owner = r.u_email ? { name: r.u_name, email: r.u_email, mobile: r.u_mobile, userType: r.u_type } : null;
    const item = rowToItem(r);
    const masked = viewer.role === "reviewer_demo" && !item.sample;
    return {
      ...item,
      ...(masked ? { storageNotes: item.storageNotes ? "•••" : "", decisionReason: item.decisionReason ? "•••" : "" } : {}),
      photos: r.photo_count,
      owner: owner && viewer.role === "reviewer_demo" ? MASK : owner,
    };
  });
}

export async function getOwner(userId: string | null, viewer: { role: Role }) {
  if (!userId) return null;
  const rows = (await sql()`SELECT full_name, email, mobile, user_type FROM erx3_users WHERE id = ${userId}`) as any[];
  if (!rows.length) return null;
  if (viewer.role === "reviewer_demo") return MASK;
  return { name: rows[0].full_name, email: rows[0].email, mobile: rows[0].mobile, userType: rows[0].user_type };
}


/** Anonymised monthly aggregates. No names, emails, phone numbers, references or free text. */
export async function exportCsv(includeDemo: boolean): Promise<string> {
  await ensure();
  const all = (await sql()`SELECT kind, name, category, emirate, status, quantity, sample, created_at FROM erx3_items`) as any[];
  const rows = includeDemo ? all : all.filter((r) => !r.sample);
  const groups = new Map<string, { items: number; boxes: number }>();
  for (const r of rows) {
    const month = new Date(r.created_at).toISOString().slice(0, 7);
    const category = r.kind === "medicine" ? medicineCategory(r.name) : r.category;
    const key = [month, r.kind, category, r.emirate, r.status, r.sample ? "demo" : "real"].join(",");
    const g = groups.get(key) ?? { items: 0, boxes: 0 };
    g.items += 1;
    g.boxes += Number(r.quantity);
    groups.set(key, g);
  }
  const lines = ["month,kind,category,emirate,status,data,items,quantity"];
  for (const [k, g] of [...groups.entries()].sort()) lines.push(`${k},${g.items},${g.boxes}`);
  return lines.join("\n") + "\n";
}

/** Removes accounts and submissions made while testing. Keeps admins, the demo reviewer, demonstration data and records from the first version. */
export async function clearTestData(): Promise<{ users: number; items: number }> {
  await ensure();
  const q = sql();
  const users = (await q`SELECT id, email FROM erx3_users`) as any[];
  const victims = testDataVictims(users);
  if (!victims.length) return { users: 0, items: 0 };
  const items = (await q`SELECT count(*)::int AS n FROM erx3_items WHERE user_id = ANY(${victims})`) as any[];
  await q.transaction([
    q`DELETE FROM erx3_submissions WHERE user_id = ANY(${victims})`,
    q`DELETE FROM erx3_partners WHERE contact_user_id = ANY(${victims}) AND sample = false`,
    q`DELETE FROM erx3_users WHERE id = ANY(${victims})`,
  ]);
  // Uploaded files live under items/<userId>/, attached to an item or not.
  for (const id of victims) {
    const { blobs } = await list({ prefix: `items/${id}/` }).catch(() => ({ blobs: [] as { pathname: string }[] }));
    if (blobs.length) await del(blobs.map((b) => b.pathname)).catch(() => {});
  }
  return { users: victims.length, items: items[0].n };
}
