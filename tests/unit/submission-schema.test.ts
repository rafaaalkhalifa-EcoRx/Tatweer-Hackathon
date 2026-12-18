import { describe, expect, it } from "vitest";
import { submissionSchema } from "@/lib/submission-schema";

const medicine = {
  kind: "medicine",
  name: "Paracetamol",
  ingredient: "Paracetamol",
  strength: "500 mg",
  form: "tablet",
  quantity: 2,
  unitsPerBox: 24,
  expiry: "2028-01-31",
  batch: "AB123",
  packaging: "intact",
  storageOk: true,
  refrigeration: false,
  controlled: "no",
};
const consumable = { kind: "consumable", category: "diapers", name: "Adult diapers L", quantity: 2, unit: "pack", expiry: null, packaging: "sealed", storageNotes: "" };
const base = { items: [medicine, consumable], idempotencyKey: "4b9f1c2e-1d7a-4c1e-9f2a-0a1b2c3d4e5f", declarationVersion: "2026-12", accepted: true, emirate: "abu_dhabi", area: "ruwais" };

describe("submissionSchema", () => {
  it("keeps a scanned pack code only when its check digit is right", () => {
    const ok = submissionSchema.parse({ ...base, items: [{ ...medicine, gtin: "06291100145010" }, { ...consumable, gtin: "06291100145010" }] });
    expect(ok.items.map((i) => i.gtin)).toEqual(["06291100145010", "06291100145010"]);
    expect(submissionSchema.safeParse({ ...base, items: [{ ...medicine, gtin: "06291100145017" }] }).success).toBe(false);
    expect(submissionSchema.parse(base).items[0].gtin).toBeNull();
  });
  it("accepts a mixed submission", () => {
    expect(submissionSchema.safeParse(base).success).toBe(true);
  });
  it("requires the regulatory notice to be accepted", () => {
    expect(submissionSchema.safeParse({ ...base, accepted: false }).success).toBe(false);
  });
  it("limits a submission to 20 items and at least one", () => {
    expect(submissionSchema.safeParse({ ...base, items: Array(21).fill(medicine) }).success).toBe(false);
    expect(submissionSchema.safeParse({ ...base, items: [] }).success).toBe(false);
  });
  it("rejects names that look like personal or prescription data", () => {
    for (const name of ["Paracetamol for patient Ali", "call +971501234567", "Dr Smith prescription", "call me 050 123 4567", "وصفة محمد"])
      expect(submissionSchema.safeParse({ ...base, items: [{ ...medicine, name }] }).success).toBe(false);
  });
  it("accepts real medicine names that resemble personal data", () => {
    for (const name of ["Gliclazide MR 60 mg", "Diamicron MR 60", "Atorvastatin Dr. Reddy's", "Penicillin G 1 200 000 IU", "Insulin glargine 100 units/ml"])
      expect(submissionSchema.safeParse({ ...base, items: [{ ...medicine, name }] }).success, name).toBe(true);
  });
  it("rejects phone numbers in Arabic-Indic digits", () => {
    expect(submissionSchema.safeParse({ ...base, items: [{ ...medicine, name: "باراسيتامول ٠٥٠١٢٣٤٥٦٧" }] }).success).toBe(false);
  });
  it("keeps Arabic and long-but-valid names, and rejects over-long ones", () => {
    expect(submissionSchema.safeParse({ ...base, items: [{ ...medicine, name: "باراسيتامول ٥٠٠ ملغ" }] }).success).toBe(true);
    expect(submissionSchema.safeParse({ ...base, items: [{ ...medicine, name: "x".repeat(121) }] }).success).toBe(false);
  });
  it("validates quantities, dates and enum values", () => {
    expect(submissionSchema.safeParse({ ...base, items: [{ ...medicine, quantity: 0 }] }).success).toBe(false);
    expect(submissionSchema.safeParse({ ...base, items: [{ ...medicine, quantity: 1000 }] }).success).toBe(false);
    expect(submissionSchema.safeParse({ ...base, items: [{ ...medicine, expiry: "2028-13-40" }] }).success).toBe(false);
    expect(submissionSchema.safeParse({ ...base, items: [{ ...consumable, category: "toys" }] }).success).toBe(false);
  });
  it("requires an expiry for medicines but not for consumables", () => {
    expect(submissionSchema.safeParse({ ...base, items: [{ ...medicine, expiry: null }] }).success).toBe(false);
    expect(submissionSchema.safeParse({ ...base, items: [consumable] }).success).toBe(true);
  });
  it("rejects an area outside the emirate", () => {
    expect(submissionSchema.safeParse({ ...base, emirate: "dubai", area: "ruwais" }).success).toBe(false);
  });
});
