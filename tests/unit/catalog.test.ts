import { describe, expect, it } from "vitest";
import { MEDICINES, normalize, searchMedicines } from "@/lib/catalog/medicines";
import { CONSUMABLES, searchConsumables } from "@/lib/catalog/consumables";
import { CONSUMABLE_CATEGORIES, MUST_BE_SEALED_ORIGINAL } from "@/lib/domain";
import { CATEGORIES, FORMS } from "@/lib/types";

describe("normalize", () => {
  it("folds Arabic letter variants and diacritics", () => {
    expect(normalize("إيبوبروفين")).toBe(normalize("ايبوبروفين"));
    expect(normalize("أَمُوكْسِيسِيلِين")).toBe(normalize("اموكسيسيلين"));
    expect(normalize("حبة")).toBe(normalize("حبه"));
    expect(normalize("Paracétamol")).toBe("paracetamol");
  });
});

describe("searchMedicines", () => {
  it("finds by English prefix first", () => {
    expect(searchMedicines("paracet")[0].name).toBe("Paracetamol");
  });
  it("finds by Arabic name", () => {
    expect(searchMedicines("باراسيتامول")[0].name).toBe("Paracetamol");
  });
  it("finds by active ingredient inside combinations", () => {
    expect(searchMedicines("clavulan").map((m) => m.name)).toContain("Amoxicillin + clavulanic acid");
  });
  it("returns nothing for an empty or junk query", () => {
    expect(searchMedicines("")).toEqual([]);
    expect(searchMedicines("zzzzzz")).toEqual([]);
  });
  it("caps results", () => {
    expect(searchMedicines("a").length).toBeLessThanOrEqual(12);
  });
});

describe("catalog data", () => {
  it("has a substantial, valid medicine list with unique names", () => {
    expect(MEDICINES.length).toBeGreaterThanOrEqual(120);
    expect(new Set(MEDICINES.map((m) => m.name)).size).toBe(MEDICINES.length);
    for (const m of MEDICINES) {
      expect(m.strengths.length).toBeGreaterThan(0);
      expect(m.forms.every((f) => (FORMS as readonly string[]).includes(f))).toBe(true);
      expect((CATEGORIES as readonly string[]).includes(m.category)).toBe(true);
      expect(m.ar.length).toBeGreaterThan(1);
    }
  });
  it("marks insulin as needing refrigeration and tramadol as controlled", () => {
    expect(MEDICINES.find((m) => m.name === "Insulin glargine")?.fridge).toBe(true);
    expect(MEDICINES.find((m) => m.name === "Tramadol")?.controlled).toBe(true);
  });
  it("lists every consumable category from the brief, with sealed-original rules", () => {
    expect(CONSUMABLES.map((c) => c.key)).toEqual([...CONSUMABLE_CATEGORIES]);
    for (const k of MUST_BE_SEALED_ORIGINAL) expect(CONSUMABLES.find((c) => c.key === k)?.mustBeSealedOriginal).toBe(true);
    expect(searchConsumables("حفاض")[0].key).toBe("diapers");
    expect(searchConsumables("syring")[0].key).toBe("syringes");
  });
});

import { medicineCategory } from "@/lib/catalog/medicines";
describe("medicineCategory", () => {
  it("matches exact and strength-suffixed names to the catalogue category", () => {
    expect(medicineCategory("Paracetamol")).toBe("analgesic");
    expect(medicineCategory("Paracetamol 500 mg")).toBe("analgesic");
    expect(medicineCategory("Amoxicillin + clavulanic acid 625 mg")).toBe("anti_infective");
    expect(medicineCategory("Salbutamol 100 mcg inhaler")).toBe("respiratory");
  });
  it("falls back to other for unknown names", () => {
    expect(medicineCategory("Herbal mix")).toBe("other");
  });
});
