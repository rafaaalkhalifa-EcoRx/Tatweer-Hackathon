import "server-only";
import type { Status } from "../domain";
import { ensure, iso, sql } from "./db";

export type NotificationKind =
  | "status_changed"
  | "info_requested"
  | "user_replied"
  | "referral_new"
  | "referral_withdrawn"
  | "partner_update"
  | "partner_declined"
  | "partner_decision";

export interface Notification {
  id: number;
  itemId: string | null;
  itemName: string | null;
  kind: NotificationKind;
  from: Status | null;
  to: Status | null;
  note: string | null;
  read: boolean;
  createdAt: string;
}

export async function notify(userId: string, n: { itemId: string; kind: NotificationKind; from: Status | null; to: Status | null; note: string | null }) {
  await sql()`INSERT INTO erx3_notifications (user_id, item_id, kind, from_status, to_status, note) VALUES (${userId}, ${n.itemId}, ${n.kind}, ${n.from}, ${n.to}, ${n.note})`;
}

/** Partner and referral events. The note carries a short code (for example "accepted") and, after a colon, any reason. */
export async function notifyPartnerEvent(userId: string, n: { kind: NotificationKind; itemId: string | null; note: string | null }) {
  await sql()`INSERT INTO erx3_notifications (user_id, item_id, kind, note) VALUES (${userId}, ${n.itemId}, ${n.kind}, ${n.note})`;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function listNotifications(userId: string, limit = 50): Promise<{ items: Notification[]; unread: number }> {
  await ensure();
  const rows = (await sql()`SELECT n.*, i.name AS item_name FROM erx3_notifications n LEFT JOIN erx3_items i ON i.id = n.item_id
    WHERE n.user_id = ${userId} ORDER BY n.created_at DESC, n.id DESC LIMIT ${limit}`) as any[];
  const unread = (await sql()`SELECT count(*)::int AS n FROM erx3_notifications WHERE user_id = ${userId} AND read_at IS NULL`) as any[];
  return {
    unread: unread[0].n,
    items: rows.map((r) => ({
      id: Number(r.id),
      itemId: r.item_id,
      itemName: r.item_name,
      kind: r.kind,
      from: r.from_status,
      to: r.to_status,
      note: r.note,
      read: r.read_at !== null,
      createdAt: iso(r.created_at),
    })),
  };
}

export async function markRead(userId: string, ids: number[] | "all") {
  if (ids === "all") await sql()`UPDATE erx3_notifications SET read_at = now() WHERE user_id = ${userId} AND read_at IS NULL`;
  else if (ids.length) await sql()`UPDATE erx3_notifications SET read_at = now() WHERE user_id = ${userId} AND id = ANY(${ids}) AND read_at IS NULL`;
}
