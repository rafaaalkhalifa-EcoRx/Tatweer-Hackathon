import "server-only";
import type { Item, Outcome, Role, Status } from "../domain";
import { canTransition, reasonRequired } from "../status";
import { ensure, iso, rowToItem, sql } from "./db";
import { siteUrl } from "./http";
import { sendMail } from "./mail";
import { statusEmail } from "./mail-templates";
import { notify } from "./notifications";
import { closeAfterOutcome, endOpenReferral, referItem, referralsForItem, type Referral } from "./referrals";
import { HttpError } from "./session";
import { adminUserIds, getUser } from "./users";

export interface ItemEvent {
  id: number;
  action: string;
  from: string | null;
  to: string | null;
  note: string | null;
  actorRole: string;
  at: string;
}

export interface OutcomeRecord {
  receivedAt: string | null;
  outcome: Outcome | null;
  outcomeAt: string | null;
  evidenceNote: string;
}

export interface ItemDetail {
  item: Item;
  events: ItemEvent[];
  photos: string[];
  outcome: OutcomeRecord | null;
  referrals: Referral[];
}

type Viewer = { id: string; role: Role };

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function listMyItems(userId: string): Promise<(Item & { photos: number })[]> {
  await ensure();
  const rows = (await sql()`SELECT i.*, (SELECT count(*)::int FROM erx3_photos p WHERE p.item_id = i.id) AS photo_count
    FROM erx3_items i WHERE i.user_id = ${userId} ORDER BY i.created_at DESC, i.id LIMIT 500`) as any[];
  return rows.map((r) => ({ ...rowToItem(r), photos: r.photo_count }));
}

/** Owner, admins, and the demo reviewer for demonstration items. Anyone else gets null (shown as 404). */
export function canView(viewer: Viewer, item: Pick<Item, "userId" | "sample">) {
  if (viewer.role === "admin") return true;
  if (viewer.role === "reviewer_demo") return item.sample || item.userId === viewer.id;
  return item.userId !== null && item.userId === viewer.id;
}

export async function getItemDetail(id: string): Promise<ItemDetail | null> {
  await ensure();
  const rows = (await sql()`SELECT * FROM erx3_items WHERE id = ${id}`) as any[];
  if (!rows.length) return null;
  const [events, photos, outcome] = await Promise.all([
    sql()`SELECT * FROM erx3_events WHERE item_id = ${id} ORDER BY at ASC, id ASC`,
    sql()`SELECT pathname FROM erx3_photos WHERE item_id = ${id} ORDER BY id`,
    sql()`SELECT * FROM erx3_outcomes WHERE item_id = ${id}`,
  ]);
  const o = (outcome as any[])[0];
  return {
    item: rowToItem(rows[0]),
    events: (events as any[]).map((e) => ({ id: Number(e.id), action: e.action, from: e.from_value, to: e.to_value, note: e.note, actorRole: e.actor_role, at: iso(e.at) })),
    photos: (photos as any[]).map((p) => p.pathname),
    outcome: o
      ? { receivedAt: o.received_at ? iso(o.received_at) : null, outcome: o.outcome, outcomeAt: o.outcome_at ? iso(o.outcome_at) : null, evidenceNote: o.evidence_note }
      : null,
    referrals: await referralsForItem(id),
  };
}

const PARTNER_NOTES = new Set(["partner_declined", "referral_withdrawn"]);

export async function getItemFor(viewer: Viewer, id: string): Promise<ItemDetail | null> {
  const d = await getItemDetail(id);
  if (!d || !canView(viewer, d.item)) return null;
  if (viewer.role === "admin" || viewer.role === "reviewer_demo") return d;
  // Donors see what happened with a partner, not the partner's notes or the reasons for ending a referral.
  return {
    ...d,
    events: d.events.map((e) => (PARTNER_NOTES.has(e.action) || e.actorRole === "partner" ? { ...e, note: null } : e)),
    outcome: d.outcome ? { ...d.outcome, evidenceNote: "" } : null,
    referrals: [],
  };
}

/** The donor answers a request for more information; the item goes back to assessment. */
export async function replyToRequest(user: Viewer, id: string, note: string) {
  const d = await getItemDetail(id);
  if (!d || d.item.userId !== user.id) throw new HttpError(404, "not_found");
  if (d.item.status !== "info_required") throw new HttpError(409, "not_waiting");
  const q = sql();
  const rows = (await q`UPDATE erx3_items SET status = 'under_assessment', updated_at = now() WHERE id = ${id} AND status = 'info_required' RETURNING id`) as any[];
  if (!rows.length) throw new HttpError(409, "not_waiting");
  await q.transaction([
    q`INSERT INTO erx3_events (item_id, action, from_value, to_value, note, actor_id, actor_role) VALUES (${id}, 'user_replied', 'info_required', 'under_assessment', ${note}, ${user.id}, 'user')`,
  ]);
  for (const adminId of await adminUserIds()) await notify(adminId, { itemId: id, kind: "user_replied", from: "info_required", to: "under_assessment", note });
}

/** Admin decision. Writes the audit event, the owner's notification and (when configured) an email. */
export async function changeStatus(actor: Viewer, id: string, to: Status, opts: { reason: string; partnerId?: string }) {
  const d = await getItemDetail(id);
  if (!d) throw new HttpError(404, "not_found");
  if (actor.role === "reviewer_demo" && !d.item.sample) throw new HttpError(403, "demo_only");
  const from = d.item.status;
  if (!canTransition(from, to)) throw new HttpError(409, "invalid_transition");
  const reason = opts.reason.trim();
  if (reasonRequired(from, to) && reason.length < 5) throw new HttpError(422, "reason_required");

  const q = sql();
  if (to === "referred") {
    await referItem(actor, d.item, (opts.partnerId ?? "").trim(), reason);
  } else {
    const updated = (await q`UPDATE erx3_items SET status = ${to}, decision_reason = ${reason || d.item.decisionReason}, updated_at = now()
      WHERE id = ${id} AND status = ${from} RETURNING id`) as any[];
    if (!updated.length) throw new HttpError(409, "changed_meanwhile");
    await q`INSERT INTO erx3_events (item_id, action, from_value, to_value, note, actor_id, actor_role)
      VALUES (${id}, ${to === "info_required" ? "info_requested" : "status_changed"}, ${from}, ${to}, ${reason || null}, ${actor.id}, ${actor.role})`;
    // Closing a referred item ends its referral as well, and the partner is told.
    if (from === "referred") await endOpenReferral(actor, id, reason, false);
  }

  if (d.item.userId) {
    await notify(d.item.userId, { itemId: id, kind: to === "info_required" ? "info_requested" : "status_changed", from, to, note: reason || null });
    const owner = await getUser(d.item.userId);
    if (owner)
      await sendMail(owner.email, statusEmail({ name: owner.fullName, itemId: id, itemName: d.item.name, status: to, note: reason, url: `${siteUrl()}/items/${id}` }));
  }
  return getItemDetail(id);
}

export async function setFlag(actor: Viewer, id: string, flagged: boolean, note: string) {
  const d = await getItemDetail(id);
  if (!d) throw new HttpError(404, "not_found");
  if (actor.role === "reviewer_demo" && !d.item.sample) throw new HttpError(403, "demo_only");
  await sql()`UPDATE erx3_items SET flagged = ${flagged}, updated_at = now() WHERE id = ${id}`;
  await sql()`INSERT INTO erx3_events (item_id, action, note, actor_id, actor_role) VALUES (${id}, ${flagged ? "flagged" : "unflagged"}, ${note || null}, ${actor.id}, ${actor.role})`;
  return getItemDetail(id);
}

/** Records what happened after referral, on behalf of the partner, until partners report directly. */
export async function recordOutcome(actor: Viewer, id: string, step: Outcome, note: string) {
  const d = await getItemDetail(id);
  if (!d) throw new HttpError(404, "not_found");
  if (actor.role === "reviewer_demo" && !d.item.sample) throw new HttpError(403, "demo_only");
  if (d.item.status !== "referred" && d.item.status !== "closed") throw new HttpError(409, "not_referred");
  const hasReferral = d.events.some((e) => e.to === "referred");
  if (!hasReferral) throw new HttpError(409, "not_referred");
  if (step !== "received" && !d.outcome?.receivedAt) throw new HttpError(409, "not_received");
  if (step !== "received" && d.outcome?.outcome) throw new HttpError(409, "outcome_recorded");
  const q = sql();
  if (step === "received")
    await q`INSERT INTO erx3_outcomes (item_id, received_at, evidence_note, recorded_by) VALUES (${id}, now(), ${note}, ${actor.id})
      ON CONFLICT (item_id) DO UPDATE SET received_at = COALESCE(erx3_outcomes.received_at, now()), evidence_note = ${note}`;
  else await q`UPDATE erx3_outcomes SET outcome = ${step}, outcome_at = now(), evidence_note = ${note}, recorded_by = ${actor.id} WHERE item_id = ${id}`;
  await q`INSERT INTO erx3_events (item_id, action, to_value, note, actor_id, actor_role) VALUES (${id}, ${"outcome_" + step}, ${step}, ${note || null}, ${actor.id}, ${actor.role})`;
  // Keeps the partner's referral in step when EcoRx records on the partner's behalf.
  await q`UPDATE erx3_referrals SET status = ${step}, updated_at = now() WHERE item_id = ${id} AND status IN ('pending', 'accepted', 'received')`;
  if (step !== "received") await closeAfterOutcome(actor, id);
  return getItemDetail(id);
}
