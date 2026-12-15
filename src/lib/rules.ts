import { z } from "zod";
import {
  AREAS,
  CATEGORIES,
  CONDITIONS,
  EMIRATES,
  EMIRATE_AREAS,
  FORMS,
  PACKAGING,
  type MedicineRecord,
  type NewRecordInput,
  type Pathway,
  type Emirate,
} from "./types";

export const newRecordSchema = z.object({
  name: z.string().trim().min(2).max(80),
  category: z.enum(CATEGORIES),
  form: z.enum(FORMS),
  quantity: z.coerce.number().int().min(1).max(500),
  expiry: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  condition: z.enum(CONDITIONS),
  packaging: z.enum(PACKAGING),
  emirate: z.enum(EMIRATES),
  area: z.enum(AREAS),
}).refine((d) => d.area === "other" || (EMIRATE_AREAS[d.emirate] as readonly string[]).includes(d.area), { path: ["area"] });

/** Words that suggest someone typed personal/prescription data into the name field. */
const PERSONAL_HINTS = /(@|\+?\d{7,}|patient|prescri|mr\.|mrs\.|dr\.|مريض|وصفة)/i;

export function looksPersonal(name: string) {
  return PERSONAL_HINTS.test(name);
}

export function daysUntil(dateISO: string, now = new Date()) {
  const d = new Date(dateISO + "T00:00:00Z").getTime();
  const t = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((d - t) / 86400000);
}

export type RuleReason =
  | "expired_condition"
  | "past_expiry"
  | "damaged"
  | "opened"
  | "special_form"
  | "short_expiry"
  | "solid_sealed_ok"
  | "non_solid";

/**
 * Transparent, fixed rule set. It only *proposes* a pathway; a human reviewer
 * decides, and any real recovery or disposal requires authorised partners.
 */
export function suggestPathway(r: Pick<NewRecordInput, "condition" | "packaging" | "form" | "expiry">, now = new Date()): {
  pathway: Pathway;
  reasons: RuleReason[];
} {
  const reasons: RuleReason[] = [];
  const days = daysUntil(r.expiry, now);
  if (r.condition === "damaged") reasons.push("damaged");
  if (r.condition === "expired") reasons.push("expired_condition");
  if (days <= 0 && r.condition !== "expired") reasons.push("past_expiry");
  if (reasons.length) return { pathway: "disposal", reasons };

  if (r.packaging === "opened") reasons.push("opened");
  if (r.form === "injection_pen" || r.form === "inhaler") reasons.push("special_form");
  if (days > 0 && days < 90) reasons.push("short_expiry");
  if (r.form !== "tablet" && r.form !== "capsule" && r.form !== "injection_pen" && r.form !== "inhaler")
    reasons.push("non_solid");
  if (reasons.length) return { pathway: "assessment", reasons };

  return { pathway: "recovery", reasons: ["solid_sealed_ok"] };
}

const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODES: Record<Emirate, string> = {
  abu_dhabi: "AUH",
  dubai: "DXB",
  sharjah: "SHJ",
  ajman: "AJM",
  umm_al_quwain: "UAQ",
  ras_al_khaimah: "RAK",
  fujairah: "FUJ",
};
export function makeId(emirate: Emirate, rand: () => number = Math.random) {
  let s = "";
  for (let i = 0; i < 6; i++) s += ALPH[Math.floor(rand() * ALPH.length)];
  return `ERX-${CODES[emirate]}-${s}`;
}

export interface Stats {
  total: number;
  quantity: number;
  byPathway: Record<Pathway, { records: number; quantity: number }>;
  byCategory: Record<string, number>;
  byForm: Record<string, number>;
  byCondition: Record<string, number>;
  byArea: Record<string, number>;
  byEmirate: Record<string, number>;
  trend: { date: string; count: number }[];
  reviewed: number;
  sampleCount: number;
  userCount: number;
}

export function computeStats(records: MedicineRecord[], days = 30, now = new Date()): Stats {
  const byPathway = {
    assessment: { records: 0, quantity: 0 },
    recovery: { records: 0, quantity: 0 },
    disposal: { records: 0, quantity: 0 },
  } as Stats["byPathway"];
  const byCategory: Record<string, number> = {};
  const byForm: Record<string, number> = {};
  const byCondition: Record<string, number> = {};
  const byArea: Record<string, number> = {};
  const byEmirate: Record<string, number> = {};
  let quantity = 0;
  let reviewed = 0;
  let sampleCount = 0;
  const dayMap = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    dayMap.set(d.toISOString().slice(0, 10), 0);
  }
  for (const r of records) {
    quantity += r.quantity;
    byPathway[r.pathway].records++;
    byPathway[r.pathway].quantity += r.quantity;
    byCategory[r.category] = (byCategory[r.category] ?? 0) + 1;
    byForm[r.form] = (byForm[r.form] ?? 0) + 1;
    byCondition[r.condition] = (byCondition[r.condition] ?? 0) + 1;
    byArea[r.area] = (byArea[r.area] ?? 0) + 1;
    byEmirate[r.emirate] = (byEmirate[r.emirate] ?? 0) + 1;
    if (r.reviewedAt) reviewed++;
    if (r.sample) sampleCount++;
    const k = r.createdAt.slice(0, 10);
    if (dayMap.has(k)) dayMap.set(k, (dayMap.get(k) ?? 0) + 1);
  }
  return {
    total: records.length,
    quantity,
    byPathway,
    byCategory,
    byForm,
    byCondition,
    byArea,
    byEmirate,
    trend: [...dayMap.entries()].map(([date, count]) => ({ date, count })),
    reviewed,
    sampleCount,
    userCount: records.length - sampleCount,
  };
}
