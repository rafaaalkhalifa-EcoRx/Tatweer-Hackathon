import { z } from "zod";
import { EMIRATES, type Emirate, type ItemKind, type Role } from "./domain";

export const AUTHORITIES = ["doh", "dha", "mohap", "ehs", "other"] as const;
export type Authority = (typeof AUTHORITIES)[number];

export const PARTNER_KINDS = ["medicine", "consumable", "both"] as const;
export type PartnerKind = (typeof PARTNER_KINDS)[number];

export const PARTNER_STATUSES = ["pending", "approved", "rejected", "suspended"] as const;
export type PartnerStatus = (typeof PARTNER_STATUSES)[number];

export const REFERRAL_STATUSES = ["pending", "accepted", "declined", "received", "recovered", "disposed", "withdrawn"] as const;
export type ReferralStatus = (typeof REFERRAL_STATUSES)[number];

/** Referrals that still hold the item; at most one per item. */
export const ACTIVE_REFERRAL: ReferralStatus[] = ["pending", "accepted", "received"];

const MOVES: Record<ReferralStatus, ReferralStatus[]> = {
  pending: ["accepted", "declined", "withdrawn"],
  accepted: ["received", "withdrawn"],
  received: ["recovered", "disposed"],
  declined: [],
  recovered: [],
  disposed: [],
  withdrawn: [],
};

export const canReferralMove = (from: ReferralStatus, to: ReferralStatus) => MOVES[from].includes(to);

export const partnerApplicationSchema = z.object({
  organisation: z.string().trim().min(2).max(120),
  licenceNo: z.string().trim().min(2).max(60),
  authority: z.enum(AUTHORITIES),
  emirates: z
    .array(z.enum(EMIRATES))
    .min(1)
    .max(EMIRATES.length)
    .transform((e) => [...new Set(e)]),
  accepts: z.enum(PARTNER_KINDS),
  note: z.string().trim().max(500).default(""),
});
export type PartnerApplication = z.infer<typeof partnerApplicationSchema>;

export function partnerServes(p: { emirates: readonly string[]; accepts: PartnerKind; status: PartnerStatus }, item: { emirate: Emirate; kind: ItemKind }) {
  return p.status === "approved" && p.emirates.includes(item.emirate) && (p.accepts === "both" || p.accepts === item.kind);
}

/** An approved partner contact works as a partner; configured roles always win. */
export function roleWithPartner(role: Role, partnerStatus: PartnerStatus | null): Role {
  if (role !== "user") return role;
  return partnerStatus === "approved" ? "partner" : "user";
}
