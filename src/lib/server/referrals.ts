import "server-only";
import type { Item, Role } from "../domain";
import { medicineCategory } from "../catalog/medicines";
import { partnerStats } from "../partner-stats";
import { canReferralMove, partnerServes, type ReferralStatus } from "../partners";
import { referralEmail } from "./mail-templates";
import { sendMail } from "./mail";
import { ensure, iso, rowToItem, sql } from "./db";
import { siteUrl } from "./http";
import { notify, notifyPartnerEvent } from "./notifications";
import { getPartner, partnerForUser } from "./partners";
import { HttpError } from "./session";
import { adminUserIds, getUser } from "./users";

type Viewer = { id: string; role: Role };

export interface Referral {
  id: number;
  itemId: string;
  partnerId: string;
  organisation: string;
  status: ReferralStatus;
  reason: string | null;
  createdAt: string;
  updatedAt: string;
}

/** What a partner may see of an item: the product and where it is, never who donated it. */
export type PartnerItem = Omit<Item, "userId" | "submissionId" | "decisionReason" | "flagged" | "referredTo">;

/* eslint-disable @typescript-eslint/no-explicit-any */
const rowToReferral = (r: any): Referral => ({
  id: Number(r.id),
  itemId: r.item_id,
  partnerId: r.partner_id,
  organisation: r.organisation,
  status: r.status,
  reason: r.reason,
  createdAt: iso(r.created_at),
  updatedAt: iso(r.updated_at),
});

function forPartner(item: Item): PartnerItem {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { userId, submissionId, decisionReason, flagged, referredTo, ...rest } = item;
  return rest;
}

export async function referralsForItem(itemId: string): Promise<Referral[]> {
  const rows = (await sql()`SELECT r.*, p.organisation FROM erx3_referrals r JOIN erx3_partners p ON p.id = r.partner_id
    WHERE r.item_id = ${itemId} ORDER BY r.created_at, r.id`) as any[];
  return rows.map(rowToReferral);
}

/** Moves an eligible item to a partner that serves its emirate and kind. Called from the admin's status change. */
export async function referItem(actor: Viewer, item: Item, partnerId: string, reason: string) {
  const partner = partnerId ? await getPartner(partnerId) : null;
  if (!partner) throw new HttpError(422, "partner_required");
  if (!partnerServes(partner, item)) throw new HttpError(422, "partner_mismatch");
  if (partner.sample !== item.sample) throw new HttpError(422, "partner_mismatch");
  let rows: any[];
  try {
    rows = (await sql()`WITH moved AS (
        UPDATE erx3_items SET status = 'referred', decision_reason = ${reason}, referred_to = ${partner.organisation}, updated_at = now()
        WHERE id = ${item.id} AND status = 'eligible_referral' RETURNING id
      )
      INSERT INTO erx3_referrals (item_id, partner_id, created_by) SELECT id, ${partner.id}, ${actor.id} FROM moved RETURNING id`) as any[];
  } catch (e) {
    if ((e as { code?: string }).code === "23505") throw new HttpError(409, "already_referred");
    throw e;
  }
  if (!rows.length) throw new HttpError(409, "changed_meanwhile");
  await sql()`INSERT INTO erx3_events (item_id, action, from_value, to_value, note, actor_id, actor_role)
    VALUES (${item.id}, 'status_changed', 'eligible_referral', 'referred', ${`${reason} · ${partner.organisation}`}, ${actor.id}, ${actor.role})`;
  if (partner.contactUserId) {
    await notifyPartnerEvent(partner.contactUserId, { kind: "referral_new", itemId: item.id, note: null });
    const contact = await getUser(partner.contactUserId);
    if (contact)
      await sendMail(contact.email, referralEmail({ name: contact.fullName, organisation: partner.organisation, itemId: item.id, itemName: item.name, url: `${siteUrl()}/partner/${item.id}` }));
  }
  return partner;
}

async function itemRow(id: string): Promise<Item | null> {
  const rows = (await sql()`SELECT * FROM erx3_items WHERE id = ${id}`) as any[];
  return rows.length ? rowToItem(rows[0]) : null;
}

async function latestFor(partnerId: string, itemId: string) {
  const rows = (await sql()`SELECT r.*, p.organisation FROM erx3_referrals r JOIN erx3_partners p ON p.id = r.partner_id
    WHERE r.item_id = ${itemId} AND r.partner_id = ${partnerId} ORDER BY r.created_at DESC, r.id DESC LIMIT 1`) as any[];
  return rows.length ? rowToReferral(rows[0]) : null;
}

export async function listReferralsFor(user: { id: string }) {
  await ensure();
  const partner = await partnerForUser(user.id);
  if (!partner) return [];
  const rows = (await sql()`SELECT DISTINCT ON (r.item_id) r.*, p.organisation, i.name, i.kind, i.category, i.strength, i.quantity, i.unit, i.expiry, i.emirate, i.area, i.sample
    FROM erx3_referrals r JOIN erx3_partners p ON p.id = r.partner_id JOIN erx3_items i ON i.id = r.item_id
    WHERE r.partner_id = ${partner.id} ORDER BY r.item_id, r.created_at DESC, r.id DESC`) as any[];
  return rows
    .map((r) => ({
      ...rowToReferral(r),
      name: r.name as string,
      kind: r.kind as Item["kind"],
      category: r.category as Item["category"],
      strength: r.strength as string,
      quantity: Number(r.quantity),
      unit: r.unit as Item["unit"],
      expiry: r.expiry ? iso(r.expiry).slice(0, 10) : null,
      emirate: r.emirate as Item["emirate"],
      area: r.area as Item["area"],
      sample: Boolean(r.sample),
    }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getReferralFor(user: { id: string }, itemId: string) {
  await ensure();
  const partner = await partnerForUser(user.id);
  if (!partner) return null;
  const referral = await latestFor(partner.id, itemId);
  if (!referral) return null;
  const item = await itemRow(itemId);
  if (!item) return null;
  const [photos, history] = await Promise.all([
    sql()`SELECT pathname FROM erx3_photos WHERE item_id = ${itemId} ORDER BY id`,
    sql()`SELECT status, reason, created_at, updated_at FROM erx3_referrals WHERE item_id = ${itemId} AND partner_id = ${partner.id} ORDER BY created_at, id`,
  ]);
  return {
    partner: { id: partner.id, organisation: partner.organisation, status: partner.status },
    referral,
    item: forPartner(item),
    photos: partner.status === "approved" ? (photos as any[]).map((p) => p.pathname as string) : [],
    history: (history as any[]).map((h) => ({ status: h.status as ReferralStatus, reason: h.reason as string | null, at: iso(h.updated_at) })),
  };
}

export type PartnerAction = "accepted" | "declined" | "received" | "recovered" | "disposed";

export async function partnerAct(user: { id: string }, itemId: string, to: PartnerAction, note: string) {
  const partner = await partnerForUser(user.id);
  if (!partner) throw new HttpError(404, "not_found");
  if (partner.status !== "approved") throw new HttpError(403, "partner_inactive");
  const ref = await latestFor(partner.id, itemId);
  const item = ref ? await itemRow(itemId) : null;
  if (!ref || !item) throw new HttpError(404, "not_found");
  if (!canReferralMove(ref.status, to)) throw new HttpError(409, "invalid_transition");
  const text = note.trim().slice(0, 500);
  if (to === "declined" && text.length < 5) throw new HttpError(422, "reason_required");
  if ((to === "recovered" || to === "disposed") && text.length < 5) throw new HttpError(422, "note_required");

  const q = sql();
  const moved = (await q`UPDATE erx3_referrals SET status = ${to}, reason = ${text || null}, updated_at = now(),
      responded_at = COALESCE(responded_at, now()) WHERE id = ${ref.id} AND status = ${ref.status} RETURNING id`) as any[];
  if (!moved.length) throw new HttpError(409, "changed_meanwhile");
  const actor = { id: user.id, role: "partner" };
  const event = (action: string, from: string | null, toValue: string | null, n: string | null) =>
    q`INSERT INTO erx3_events (item_id, action, from_value, to_value, note, actor_id, actor_role) VALUES (${itemId}, ${action}, ${from}, ${toValue}, ${n}, ${actor.id}, ${actor.role})`;

  if (to === "declined") {
    const back = (await q`UPDATE erx3_items SET status = 'eligible_referral', referred_to = '', decision_reason = '', updated_at = now()
      WHERE id = ${itemId} AND status = 'referred' RETURNING id`) as any[];
    for (const a of await adminUserIds()) await notifyPartnerEvent(a, { kind: "partner_declined", itemId, note: `${partner.organisation}: ${text}` });
    // If EcoRx closed the item meanwhile, it stays closed and the donor is not told otherwise.
    if (back.length) {
      await event("partner_declined", "referred", "eligible_referral", `${partner.organisation}: ${text}`);
      if (item.userId) await notify(item.userId, { itemId, kind: "status_changed", from: "referred", to: "eligible_referral", note: null });
    }
    return getReferralFor(user, itemId);
  }

  if (to === "accepted") await event("partner_accepted", null, null, partner.organisation);
  if (to === "received") {
    await q`INSERT INTO erx3_outcomes (item_id, received_at, evidence_note, recorded_by) VALUES (${itemId}, now(), ${text}, ${user.id})
      ON CONFLICT (item_id) DO UPDATE SET received_at = COALESCE(erx3_outcomes.received_at, now()), evidence_note = ${text}, recorded_by = ${user.id}`;
    await event("outcome_received", null, "received", text || null);
  }
  if (to === "recovered" || to === "disposed") {
    await q`UPDATE erx3_outcomes SET outcome = ${to}, outcome_at = now(), evidence_note = ${text}, recorded_by = ${user.id} WHERE item_id = ${itemId}`;
    await event(`outcome_${to}`, null, to, text);
  }
  if (item.userId) await notifyPartnerEvent(item.userId, { kind: "partner_update", itemId, note: to });
  if (to === "recovered" || to === "disposed") await closeAfterOutcome({ id: user.id, role: "partner" }, itemId);
  return getReferralFor(user, itemId);
}

/**
 * Ends an open (pending or accepted) referral from the EcoRx side and tells the partner.
 * With returnItem, a referred item goes back to "eligible for referral" so it can be referred again.
 * Returns false when there was no open referral.
 */
export async function endOpenReferral(actor: Viewer, itemId: string, reason: string, returnItem: boolean): Promise<boolean> {
  const q = sql();
  const rows = (await q`UPDATE erx3_referrals SET status = 'withdrawn', reason = ${reason}, updated_at = now()
    WHERE item_id = ${itemId} AND status IN ('pending', 'accepted') RETURNING partner_id`) as any[];
  if (!rows.length) return false;
  const partner = await getPartner(rows[0].partner_id);
  if (partner?.contactUserId) await notifyPartnerEvent(partner.contactUserId, { kind: "referral_withdrawn", itemId, note: reason });
  if (returnItem) {
    const back = (await q`UPDATE erx3_items SET status = 'eligible_referral', referred_to = '', decision_reason = '', updated_at = now()
      WHERE id = ${itemId} AND status = 'referred' RETURNING user_id`) as any[];
    if (back.length) {
      await q`INSERT INTO erx3_events (item_id, action, from_value, to_value, note, actor_id, actor_role)
        VALUES (${itemId}, 'referral_withdrawn', 'referred', 'eligible_referral', ${reason}, ${actor.id}, ${actor.role})`;
      if (back[0].user_id) await notify(back[0].user_id, { itemId, kind: "status_changed", from: "referred", to: "eligible_referral", note: null });
    }
  }
  return true;
}

/** Closes a referred item once its outcome is confirmed, by the partner or by EcoRx on the partner's behalf. */
export async function closeAfterOutcome(actor: Viewer, itemId: string) {
  const q = sql();
  const closed = (await q`UPDATE erx3_items SET status = 'closed', decision_reason = '', updated_at = now()
    WHERE id = ${itemId} AND status = 'referred' RETURNING user_id`) as any[];
  if (!closed.length) return;
  await q`INSERT INTO erx3_events (item_id, action, from_value, to_value, note, actor_id, actor_role)
    VALUES (${itemId}, 'status_changed', 'referred', 'closed', null, ${actor.id}, ${actor.role})`;
  if (closed[0].user_id) await notify(closed[0].user_id, { itemId, kind: "status_changed", from: "referred", to: "closed", note: null });
}

export async function withdrawReferral(actor: Viewer, itemId: string, reason: string) {
  if (actor.role !== "admin" && actor.role !== "reviewer_demo") throw new HttpError(403, "forbidden");
  const why = reason.trim();
  if (why.length < 5) throw new HttpError(422, "reason_required");
  const item = await itemRow(itemId);
  if (!item) throw new HttpError(404, "not_found");
  if (actor.role === "reviewer_demo" && !item.sample) throw new HttpError(403, "demo_only");
  if (!(await endOpenReferral(actor, itemId, why, true))) throw new HttpError(409, "invalid_transition");
}

/** Every referral this partner has had, for its own dashboard. */
export async function partnerStatsFor(user: { id: string }) {
  await ensure();
  const partner = await partnerForUser(user.id);
  if (!partner || partner.status !== "approved") return null;
  const rows = (await sql()`SELECT r.status, r.created_at, r.responded_at, i.kind, i.name, i.category
    FROM erx3_referrals r JOIN erx3_items i ON i.id = r.item_id WHERE r.partner_id = ${partner.id}`) as any[];
  return partnerStats(
    rows.map((r) => ({
      status: r.status,
      kind: r.kind,
      category: r.kind === "medicine" ? medicineCategory(r.name) : (r.category ?? "other"),
      createdAt: iso(r.created_at),
      respondedAt: r.responded_at ? iso(r.responded_at) : null,
    })),
  );
}
