import { describe, expect, it } from "vitest";
import { emptyConsumable, emptyMedicine, toInput } from "@/app/donate/draft";

describe("toInput", () => {
  it("reports every missing answer of an empty medicine with a translatable code", () => {
    const { input, errors } = toInput(emptyMedicine());
    expect(input).toBeNull();
    expect(errors).toMatchObject({ name: "name", form: "choose", expiry: "date", packaging: "choose", storage: "choose", refrigeration: "choose", controlled: "choose" });
  });
  it("maps 'not sure' storage to null and numbers from text", () => {
    const d = { ...emptyMedicine(), name: "Paracetamol", form: "tablet" as const, quantity: "3", unitsPerBox: "24", expiry: "2028-01-31", packaging: "intact" as const, storage: "unsure" as const, refrigeration: "no" as const, controlled: "no" as const };
    expect(toInput(d).input).toMatchObject({ kind: "medicine", quantity: 3, unitsPerBox: 24, storageOk: null, refrigeration: false });
  });
  it("sends null expiry for consumables without one", () => {
    const d = { ...emptyConsumable(), category: "diapers" as const, name: "Adult diapers", noExpiry: true, packaging: "sealed" as const };
    expect(toInput(d).input).toMatchObject({ kind: "consumable", expiry: null });
  });
  it("flags personal data in the name", () => {
    expect(toInput({ ...emptyConsumable(), name: "for patient Ali" }).errors.name).toBe("personal_data");
  });
});

import { toDigits } from "@/app/donate/draft";
describe("toDigits", () => {
  it("converts Arabic-Indic digits and drops everything else", () => {
    expect(toDigits("١٢a3")).toBe("123");
  });
});

import { restoreDrafts } from "@/app/donate/draft";
describe("restoreDrafts", () => {
  it("drops browser-only previews so restored photos load from the server", () => {
    const saved = [{ photos: [{ pathname: "items/u/a.jpg", preview: "blob:http://x/1" }] }] as never;
    expect(restoreDrafts(saved)[0].photos[0].preview).toBe("");
  });
});

describe("toInput pack code", () => {
  it("passes a scanned pack code through, and none for drafts saved before scanning existed", () => {
    const d = { ...emptyMedicine(), name: "Paracetamol", form: "tablet", expiry: "2028-01-01", packaging: "intact", storage: "yes", refrigeration: "no", controlled: "no", gtin: "06291100145010" } as const;
    expect(toInput(d).input?.gtin).toBe("06291100145010");
    const old = { ...d } as Record<string, unknown>;
    delete old.gtin;
    expect(toInput(old as never).input?.gtin).toBeNull();
  });
});
