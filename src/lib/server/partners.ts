import "server-only";
import { randomInt } from "node:crypto";
import type { Role } from "../domain";
import type { Authority, PartnerApplication, PartnerKind, PartnerStatus } from "../partners";
import { partnerDecisionEmail } from "./mail-templates";
import { sendMail } from "./mail";
import { ensure, iso, sql } from "./db";
import { siteUrl } from "./http";
import { notifyPartnerEvent } from "./notifications";
import { endOpenReferral } from "./referrals";
import { HttpError } from "./session";
import { getUser } from "./users";

export interface Partner {
  id: string;
  contactUserId: string | null;
  organisation: string;
  licenceNo: string;
  authority: Authority;
  emirates: string[];
  accepts: PartnerKind;
  note: string;
  status: PartnerStatus;
  decisionReason: string | null;
  decidedAt: string | null;
  sample: boolean;
  createdAt: string;
}

type Viewer = { id: string; role: Role };

/* eslint-disable @typescript-eslint/no-explicit-any */
export function rowToPartner(r: any): Partner {
  return {
    id: r.id,
    contactUserId: r.contact_user_id,
    organisation: r.organisation,
    licenceNo: r.licence_no,
    authority: r.authority,
    emirates: r.emirates,
    accepts: r.accepts,
    note: r.note,
    status: r.status,
    decisionReason: r.decision_reason,
    decidedAt: r.decided_at ? iso(r.decided_at) : null,
    sample: r.sample,
    createdAt: iso(r.created_at),
  };
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const partnerId = () => "PTN-" + Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

export async function applyAsPartner(user: { id: string }, a: PartnerApplication): Promise<Partner> {
  await ensure();
  const rows = (await sql()`INSERT INTO erx3_partners (id, contact_user_id, organisation, licence_no, authority, emirates, accepts, note)
    VALUES (${partnerId()}, ${user.id}, ${a.organisation}, ${a.licenceNo}, ${a.authority}, ${a.emirates}, ${a.accepts}, ${a.note})
    ON CONFLICT (contact_user_id) DO NOTHING RETURNING *`) as any[];
  if (!rows.length) throw new HttpError(409, "already_applied");
  return rowToPartner(rows[0]);
}

export async function partnerForUser(userId: string): Promise<Partner | null> {
  await ensure();
  const rows = (await sql()`SELECT * FROM erx3_partners WHERE contact_user_id = ${userId}`) as any[];
  return rows.length ? rowToPartner(rows[0]) : null;
}

export async function getPartner(id: string): Promise<Partner | null> {
  await ensure();
  const rows = (await sql()`SELECT * FROM erx3_partners WHERE id = ${id}`) as any[];
  return rows.length ? rowToPartner(rows[0]) : null;
}

export async function listPartners(): Promise<(Partner & { contactName: string | null; contactEmail: string | null; active: number; completed: number })[]> {
  await ensure();
  const rows = (await sql()`SELECT p.*, u.full_name AS contact_name, u.email AS contact_email,
      (SELECT count(*)::int FROM erx3_referrals r WHERE r.partner_id = p.id AND r.status IN ('pending', 'accepted', 'received')) AS active,
      (SELECT count(*)::int FROM erx3_referrals r WHERE r.partner_id = p.id AND r.status IN ('recovered', 'disposed')) AS completed
    FROM erx3_partners p LEFT JOIN erx3_users u ON u.id = p.contact_user_id
    ORDER BY CASE p.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, p.created_at DESC LIMIT 500`) as any[];
  return rows.map((r) => ({ ...rowToPartner(r), contactName: r.contact_name, contactEmail: r.contact_email, active: r.active, completed: r.completed }));
}

const DECISIONS: Record<PartnerStatus, PartnerStatus[]> = {
  pending: ["approved", "rejected"],
  approved: ["suspended"],
  suspended: ["approved"],
  rejected: ["approved"],
};

export async function decidePartner(actor: Viewer, id: string, to: PartnerStatus, reason: string): Promise<Partner> {
  if (actor.role !== "admin") throw new HttpError(403, "forbidden");
  const p = await getPartner(id);
  if (!p || p.sample) throw new HttpError(404, "not_found");
  if (!DECISIONS[p.status].includes(to)) throw new HttpError(409, "invalid_transition");
  const why = reason.trim();
  if (why.length < 5) throw new HttpError(422, "reason_required");
  const rows = (await sql()`UPDATE erx3_partners SET status = ${to}, decision_reason = ${why}, decided_by = ${actor.id}, decided_at = now()
    WHERE id = ${id} AND status = ${p.status} RETURNING *`) as any[];
  if (!rows.length) throw new HttpError(409, "changed_meanwhile");
  // A paused partner cannot act, so its open referrals go back to EcoRx to be referred again.
  if (to === "suspended") {
    const open = (await sql()`SELECT DISTINCT item_id FROM erx3_referrals WHERE partner_id = ${id} AND status IN ('pending', 'accepted')`) as any[];
    for (const r of open) await endOpenReferral(actor, r.item_id, why, true);
  }
  if (p.contactUserId) {
    await notifyPartnerEvent(p.contactUserId, { kind: "partner_decision", itemId: null, note: `${to}:${why}` });
    const u = await getUser(p.contactUserId);
    if (u) await sendMail(u.email, partnerDecisionEmail({ name: u.fullName, organisation: p.organisation, status: to, reason: why, url: `${siteUrl()}/partner` }));
  }
  return rowToPartner(rows[0]);
}
