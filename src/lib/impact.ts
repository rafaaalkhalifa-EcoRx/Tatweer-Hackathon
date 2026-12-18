import { medicineCategory } from "./catalog/medicines";
import { applyMethods, type EnvIndicator, type Method } from "./methods";
import { STATUSES, type ConsumableCategory, type ItemKind, type Outcome, type QuantityUnit, type Status } from "./domain";
import { DHAFRA_AREAS, EMIRATES, type Area, type Category, type Emirate } from "./types";

export interface ImpactRow {
  kind: ItemKind;
  name: string;
  category: ConsumableCategory | null;
  emirate: Emirate;
  area: Area;
  status: Status;
  quantity: number;
  unit: QuantityUnit;
  sample: boolean;
  createdAt: string;
  referredAt: string | null;
  /** First time a partner accepted the item; receipt implies acceptance. */
  acceptedAt: string | null;
  receivedAt: string | null;
  outcome: Exclude<Outcome, "received"> | null;
  outcomeAt: string | null;
}

export type EnvKey = "waste_diverted" | "co2e_avoided" | "water_pollution" | "packaging";

export interface ImpactStats {
  totals: { items: number; medicineItems: number; consumableItems: number; boxesAndPacks: number; units: number; submissions?: number };
  funnel: { registered: number; screened: number; referred: number; accepted: number; received: number; recovered: number; disposed: number };
  awaitingAssessment: number;
  statuses: Record<Status, number>;
  monthly: { month: string; registered: number; referred: number; outcomes: number }[];
  byMedicineCategory: Partial<Record<Category, number>>;
  byConsumable: Partial<Record<ConsumableCategory, number>>;
  byEmirate: { emirate: Emirate; items: number; dhafra: number }[];
  environmental: EnvIndicator[];
  includesDemo: boolean;
  demoItems: number;
  generatedAt: string;
}

const dhafra = new Set<string>(DHAFRA_AREAS);

function lastMonths(now: Date, n: number) {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    out.push(d.toISOString().slice(0, 7));
  }
  return out;
}

/**
 * Aggregates for the public dashboard. Stages are counted separately:
 * registration and referral are never presented as environmental impact.
 */
export function computeImpact(all: ImpactRow[], opts: { includeDemo: boolean; now?: Date; emirate?: Emirate; methods?: Method[] }): ImpactStats {
  const now = opts.now ?? new Date();
  const rows = all.filter((r) => (opts.includeDemo || !r.sample) && (!opts.emirate || r.emirate === opts.emirate));
  const statuses = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<Status, number>;
  const byMedicineCategory: ImpactStats["byMedicineCategory"] = {};
  const byConsumable: ImpactStats["byConsumable"] = {};
  const emirates = new Map<Emirate, { items: number; dhafra: number }>(EMIRATES.map((e) => [e, { items: 0, dhafra: 0 }]));
  const months = lastMonths(now, 12);
  const monthly = new Map(months.map((m) => [m, { month: m, registered: 0, referred: 0, outcomes: 0 }]));
  const funnel = { registered: 0, screened: 0, referred: 0, accepted: 0, received: 0, recovered: 0, disposed: 0 };
  const totals = { items: 0, medicineItems: 0, consumableItems: 0, boxesAndPacks: 0, units: 0 };

  for (const r of rows) {
    totals.items++;
    if (r.kind === "medicine") {
      totals.medicineItems++;
      const c = medicineCategory(r.name);
      byMedicineCategory[c] = (byMedicineCategory[c] ?? 0) + 1;
    } else {
      totals.consumableItems++;
      if (r.category) byConsumable[r.category] = (byConsumable[r.category] ?? 0) + 1;
    }
    if (r.unit === "unit") totals.units += r.quantity;
    else totals.boxesAndPacks += r.quantity;
    statuses[r.status]++;
    const e = emirates.get(r.emirate);
    if (e) {
      e.items++;
      if (dhafra.has(r.area)) e.dhafra++;
    }
    funnel.registered++;
    if (r.status !== "submitted") funnel.screened++;
    if (r.referredAt) funnel.referred++;
    if (r.acceptedAt || r.receivedAt) funnel.accepted++;
    if (r.receivedAt) funnel.received++;
    if (r.outcome === "recovered") funnel.recovered++;
    if (r.outcome === "disposed") funnel.disposed++;
    const reg = monthly.get(r.createdAt.slice(0, 7));
    if (reg) reg.registered++;
    const ref = r.referredAt ? monthly.get(r.referredAt.slice(0, 7)) : undefined;
    if (ref) ref.referred++;
    const out = r.outcomeAt ? monthly.get(r.outcomeAt.slice(0, 7)) : undefined;
    if (out) out.outcomes++;
  }

  return {
    totals,
    funnel,
    awaitingAssessment: statuses.submitted + statuses.under_assessment + statuses.info_required,
    statuses,
    monthly: months.map((m) => monthly.get(m)!),
    byMedicineCategory,
    byConsumable,
    byEmirate: EMIRATES.map((emirate) => ({ emirate, ...emirates.get(emirate)! })),
    environmental: applyMethods(all, opts.methods ?? [], { includeDemo: opts.includeDemo, emirate: opts.emirate }),
    includesDemo: opts.includeDemo,
    demoItems: all.filter((r) => r.sample && (!opts.emirate || r.emirate === opts.emirate)).length,
    generatedAt: now.toISOString(),
  };
}
