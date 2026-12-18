import { describe, expect, it } from "vitest";
import { applyMethods, methodSchema, type Method } from "@/lib/methods";
import type { ImpactRow } from "@/lib/impact";

const row = (p: Partial<ImpactRow>): ImpactRow => ({
  kind: "medicine", name: "Paracetamol", category: null, emirate: "abu_dhabi", area: "madinat_zayed", status: "closed", quantity: 2, unit: "box", sample: false,
  createdAt: "2026-12-01T10:00:00.000Z", referredAt: "2026-12-02T00:00:00Z", acceptedAt: null, receivedAt: "2026-12-03T00:00:00Z", outcome: "disposed", outcomeAt: "2026-12-04T00:00:00Z", ...p,
});

const method = (p: Partial<Method>): Method => ({
  id: "M1", indicator: "waste_diverted", title: "Average pack weight", unit: "kg", outcomes: ["recovered", "disposed"],
  factors: [{ scope: "medicine", perPack: 0.05, perUnit: null }, { scope: "consumable:diapers", perPack: 1.2, perUnit: 0.04 }],
  source: "National medicine pack weight survey, 2025, table 3", sourceUrl: null, status: "approved", sample: false, approvedAt: "2026-12-10T00:00:00Z", ...p,
});

describe("applyMethods", () => {
  const rows = [
    row({}),
    row({ quantity: 3, outcome: "recovered" }),
    row({ outcome: null }), // no confirmed outcome
    row({ kind: "consumable", name: "Diapers", category: "diapers", quantity: 2, unit: "pack" }),
    row({ kind: "consumable", name: "Diapers", category: "diapers", quantity: 10, unit: "unit", emirate: "dubai", area: "deira" }),
    row({ kind: "consumable", name: "Gauze", category: "wound_care", quantity: 4, unit: "pack" }), // no factor
    row({ sample: true, quantity: 100 }),
  ];

  it("computes only from confirmed outcomes with an approved method", () => {
    const [w] = applyMethods(rows, [method({})], { includeDemo: false });
    expect(w).toMatchObject({ key: "waste_diverted", state: "verified_method", unit: "kg", coveredItems: 4, confirmedItems: 5 });
    // 2×0.05 + 3×0.05 + 2×1.2 + 10×0.04 = 3.05
    expect(w.value).toBeCloseTo(3.05);
    expect(w.byEmirate.dubai).toBeCloseTo(0.4);
    expect(w.byKind.consumable).toBeCloseTo(2.8);
  });

  it("keeps indicators without an approved method as not yet verified", () => {
    const out = applyMethods(rows, [method({ status: "draft" })], { includeDemo: false });
    expect(out.find((x) => x.key === "waste_diverted")).toMatchObject({ state: "not_yet_verified", value: null });
    expect(out.map((x) => x.key)).toEqual(["waste_diverted", "co2e_avoided", "water_pollution", "packaging"]);
  });

  it("uses demonstration methods only together with demonstration data, and labels them", () => {
    const demo = method({ sample: true });
    expect(applyMethods(rows, [demo], { includeDemo: false })[0].state).toBe("not_yet_verified");
    expect(applyMethods(rows, [demo], { includeDemo: true })[0]).toMatchObject({ state: "demonstration_method" });
  });

  it("never mixes demonstration data into a real method, or demonstration factors into real items", () => {
    const real = applyMethods(rows, [method({}), method({ id: "D", sample: true })], { includeDemo: true })[0];
    expect(real).toMatchObject({ state: "verified_method", confirmedItems: 5 });
    expect(real.value).toBeCloseTo(3.05);
    const demoOnly = applyMethods(rows, [method({ id: "D", sample: true })], { includeDemo: true })[0];
    expect(demoOnly).toMatchObject({ state: "demonstration_method", confirmedItems: 1 });
    expect(demoOnly.value).toBeCloseTo(5);
  });

  it("keeps an approved method without any confirmed outcome as not yet verified", () => {
    const [w] = applyMethods([row({ outcome: null })], [method({})], { includeDemo: false });
    expect(w).toMatchObject({ state: "not_yet_verified", value: null });
    expect(w.method?.title).toBe("Average pack weight");
  });

  it("counts only the outcomes the method covers", () => {
    const [w] = applyMethods(rows, [method({ outcomes: ["disposed"] })], { includeDemo: false });
    expect(w.value).toBeCloseTo(3.05 - 0.15);
  });

  it("prefers a specific category factor over the general kind factor", () => {
    const [w] = applyMethods([row({ kind: "consumable", name: "D", category: "diapers", quantity: 1, unit: "pack" })], [method({ factors: [{ scope: "consumable", perPack: 9, perUnit: null }, { scope: "consumable:diapers", perPack: 1, perUnit: null }] })], { includeDemo: false });
    expect(w.value).toBe(1);
  });
});

describe("methodSchema", () => {
  const ok = { indicator: "co2e_avoided", title: "Incineration avoided", unit: "kg CO2e", outcomes: ["disposed"], factors: [{ scope: "medicine", perPack: 0.1, perUnit: null }], source: "Peer-reviewed LCA study, Journal X 2024", sourceUrl: "https://doi.org/10.1000/xyz", notes: "" };
  it("accepts a sourced method", () => {
    expect(methodSchema.safeParse(ok).success).toBe(true);
  });
  it("requires a real source, positive factors and an https link", () => {
    expect(methodSchema.safeParse({ ...ok, source: "trust me" }).success).toBe(false);
    expect(methodSchema.safeParse({ ...ok, factors: [{ scope: "medicine", perPack: -1, perUnit: null }] }).success).toBe(false);
    expect(methodSchema.safeParse({ ...ok, factors: [] }).success).toBe(false);
    expect(methodSchema.safeParse({ ...ok, sourceUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(methodSchema.safeParse({ ...ok, factors: [{ scope: "pets", perPack: 1, perUnit: null }] }).success).toBe(false);
    expect(methodSchema.safeParse({ ...ok, factors: [{ scope: "medicine", perPack: 1, perUnit: null }, { scope: "medicine", perPack: 2, perUnit: null }] }).success).toBe(false);
    // medicines are counted in boxes, so a per-unit medicine factor would never apply
    expect(methodSchema.safeParse({ ...ok, factors: [{ scope: "medicine", perPack: null, perUnit: 0.001 }] }).success).toBe(false);
  });
});
