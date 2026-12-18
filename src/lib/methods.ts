import { z } from "zod";
import { medicineCategory } from "./catalog/medicines";
import { CONSUMABLE_CATEGORIES } from "./domain";
import type { EnvKey, ImpactRow } from "./impact";
import { CATEGORIES, type Emirate } from "./types";

export const ENV_KEYS: EnvKey[] = ["waste_diverted", "co2e_avoided", "water_pollution", "packaging"];
export const METHOD_STATUSES = ["draft", "approved", "retired"] as const;
export type MethodStatus = (typeof METHOD_STATUSES)[number];

/** "medicine", "consumable", or a kind with one category, such as "consumable:diapers". */
const SCOPES = new Set<string>(["medicine", "consumable", ...CATEGORIES.map((c) => `medicine:${c}`), ...CONSUMABLE_CATEGORIES.map((c) => `consumable:${c}`)]);

const factor = z
  .object({
    scope: z.string().refine((s) => SCOPES.has(s), "scope"),
    perPack: z.number().positive().max(10_000).nullable(),
    perUnit: z.number().positive().max(10_000).nullable(),
  })
  .refine((f) => f.perPack !== null || f.perUnit !== null, "factor");

export const methodSchema = z.object({
  indicator: z.enum(["waste_diverted", "co2e_avoided", "water_pollution", "packaging"]),
  title: z.string().trim().min(5).max(120),
  unit: z.string().trim().min(1).max(20),
  outcomes: z.array(z.enum(["recovered", "disposed"])).min(1).transform((o) => [...new Set(o)]),
  factors: z
    .array(factor)
    .min(1)
    .max(60)
    .refine((f) => new Set(f.map((x) => x.scope)).size === f.length, "duplicate_scope")
    // Medicines are counted in boxes, so medicine factors must be per box.
    .refine((f) => f.every((x) => !x.scope.startsWith("medicine") || x.perPack !== null), "medicine_per_box"),
  source: z.string().trim().min(15).max(400),
  sourceUrl: z
    .string()
    .trim()
    .url()
    .refine((u) => u.startsWith("https://"), "https")
    .nullable()
    .or(z.literal("").transform(() => null)),
  notes: z.string().trim().max(800).default(""),
});
export type MethodInput = z.infer<typeof methodSchema>;

export interface Method {
  id: string;
  indicator: EnvKey;
  title: string;
  unit: string;
  outcomes: ("recovered" | "disposed")[];
  factors: { scope: string; perPack: number | null; perUnit: number | null }[];
  source: string;
  sourceUrl: string | null;
  status: MethodStatus;
  sample: boolean;
  approvedAt: string | null;
}

export interface EnvIndicator {
  key: EnvKey;
  state: "not_yet_verified" | "verified_method" | "demonstration_method";
  value: number | null;
  unit: string | null;
  method: { id: string; title: string; source: string; sourceUrl: string | null; approvedAt: string | null } | null;
  confirmedItems: number;
  coveredItems: number;
  byEmirate: Partial<Record<Emirate, number>>;
  byKind: { medicine: number; consumable: number };
}

function factorFor(m: Method, r: ImpactRow) {
  const cat = r.kind === "medicine" ? medicineCategory(r.name) : r.category;
  return m.factors.find((f) => f.scope === `${r.kind}:${cat}`) ?? m.factors.find((f) => f.scope === r.kind) ?? null;
}

/**
 * Environmental indicators from partner-confirmed outcomes and an approved methodology only.
 * Without one, the indicator stays "not yet verified" and has no value.
 */
export function applyMethods(all: ImpactRow[], methods: Method[], opts: { includeDemo: boolean; emirate?: Emirate }): EnvIndicator[] {
  const inPlace = all.filter((r) => !opts.emirate || r.emirate === opts.emirate);
  return ENV_KEYS.map((key) => {
    const real = methods.find((m) => m.indicator === key && m.status === "approved" && !m.sample);
    const demo = opts.includeDemo ? methods.find((m) => m.indicator === key && m.status === "approved" && m.sample) : undefined;
    // A real method counts real items only; the demonstration method counts demonstration items only.
    const m = real ?? demo;
    const rows = inPlace.filter((r) => (real ? !r.sample : r.sample));
    const empty: EnvIndicator = { key, state: "not_yet_verified", value: null, unit: null, method: null, confirmedItems: 0, coveredItems: 0, byEmirate: {}, byKind: { medicine: 0, consumable: 0 } };
    if (!m) return empty;
    const ref = { id: m.id, title: m.title, source: m.source, sourceUrl: m.sourceUrl, approvedAt: m.approvedAt };
    const out: EnvIndicator = { ...empty, state: real ? "verified_method" : "demonstration_method", value: 0, unit: m.unit, method: ref };
    for (const r of rows) {
      if (!r.outcome || !m.outcomes.includes(r.outcome)) continue;
      out.confirmedItems++;
      const f = factorFor(m, r);
      const per = f ? (r.unit === "unit" ? f.perUnit : f.perPack) : null;
      if (per === null) continue;
      const v = r.quantity * per;
      out.coveredItems++;
      out.value = (out.value ?? 0) + v;
      out.byEmirate[r.emirate] = (out.byEmirate[r.emirate] ?? 0) + v;
      out.byKind[r.kind] += v;
    }
    // A method with nothing confirmed to apply to has not produced a verified figure yet.
    if (out.confirmedItems === 0) return { ...empty, method: ref };
    return out;
  });
}
