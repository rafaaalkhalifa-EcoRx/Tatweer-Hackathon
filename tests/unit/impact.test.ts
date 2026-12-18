import { describe, expect, it } from "vitest";
import { computeImpact, type ImpactRow } from "@/lib/impact";

const row = (p: Partial<ImpactRow>): ImpactRow => ({
  kind: "medicine",
  name: "Paracetamol",
  category: null,
  emirate: "abu_dhabi",
  area: "madinat_zayed",
  status: "submitted",
  quantity: 2,
  unit: "box",
  sample: false,
  createdAt: "2026-12-01T10:00:00.000Z",
  referredAt: null,
  acceptedAt: null,
  receivedAt: null,
  outcome: null,
  outcomeAt: null,
  ...p,
});

const NOW = new Date("2026-12-18T12:00:00Z");

describe("computeImpact", () => {
  const rows = [
    row({}),
    row({ status: "under_assessment" }),
    row({ status: "referred", referredAt: "2026-12-05T00:00:00Z", acceptedAt: "2026-12-05T12:00:00Z", receivedAt: "2026-12-06T00:00:00Z", outcome: "recovered", outcomeAt: "2026-12-07T00:00:00Z" }),
    row({ status: "closed", referredAt: "2026-11-05T00:00:00Z", receivedAt: "2026-11-06T00:00:00Z", outcome: "disposed", outcomeAt: "2026-11-07T00:00:00Z" }),
    row({ kind: "consumable", name: "Diapers", category: "diapers", quantity: 3, unit: "pack", emirate: "dubai", area: "deira", status: "not_eligible" }),
    row({ kind: "consumable", name: "Syringes", category: "syringes", quantity: 10, unit: "unit", status: "eligible_referral" }),
    row({ sample: true, status: "referred", referredAt: "2026-12-05T00:00:00Z" }),
  ];

  it("excludes demonstration data unless asked", () => {
    expect(computeImpact(rows, { includeDemo: false, now: NOW }).totals.items).toBe(6);
    expect(computeImpact(rows, { includeDemo: true, now: NOW }).totals.items).toBe(7);
  });

  it("separates the stages and only counts confirmed outcomes", () => {
    const s = computeImpact(rows, { includeDemo: false, now: NOW });
    expect(s.funnel).toEqual({ registered: 6, screened: 5, referred: 2, accepted: 2, received: 2, recovered: 1, disposed: 1 });
    expect(s.totals).toMatchObject({ medicineItems: 4, consumableItems: 2, boxesAndPacks: 11, units: 10 });
    expect(s.awaitingAssessment).toBe(2);
    expect(s.statuses.eligible_referral).toBe(1);
  });

  it("breaks down by category, consumable type and emirate, with the Al Dhafra pilot", () => {
    const s = computeImpact(rows, { includeDemo: false, now: NOW });
    expect(s.byMedicineCategory.analgesic).toBe(4);
    expect(s.byConsumable).toEqual({ diapers: 1, syringes: 1 });
    expect(s.byEmirate.find((e) => e.emirate === "abu_dhabi")).toMatchObject({ items: 5, dhafra: 5 });
    expect(s.byEmirate.find((e) => e.emirate === "dubai")).toMatchObject({ items: 1, dhafra: 0 });
  });

  it("builds twelve months of registrations, referrals and outcomes", () => {
    const s = computeImpact(rows, { includeDemo: false, now: NOW });
    expect(s.monthly).toHaveLength(12);
    expect(s.monthly.at(-1)).toEqual({ month: "2026-12", registered: 6, referred: 1, outcomes: 1 });
    expect(s.monthly.at(-2)).toEqual({ month: "2026-11", registered: 0, referred: 1, outcomes: 1 });
  });

  it("never reports environmental figures without a validated method", () => {
    const s = computeImpact(rows, { includeDemo: false, now: NOW });
    expect(s.environmental.map((e) => e.key)).toEqual(["waste_diverted", "co2e_avoided", "water_pollution", "packaging"]);
    expect(s.environmental.every((e) => e.state === "not_yet_verified" && e.value === null)).toBe(true);
  });
});

describe("computeImpact emirate filter", () => {
  it("limits every figure to one emirate when asked", () => {
    const s = computeImpact([row({}), row({ emirate: "dubai", area: "deira" })], { includeDemo: false, now: NOW, emirate: "dubai" });
    expect(s.totals.items).toBe(1);
    expect(s.byEmirate.find((e) => e.emirate === "abu_dhabi")?.items).toBe(0);
  });
});
