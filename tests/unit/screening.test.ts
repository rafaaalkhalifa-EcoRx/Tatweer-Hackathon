import { describe, expect, it } from "vitest";
import { addMonths, screenItem, uaeToday } from "@/lib/screening";
import type { ConsumableFields, MedicineFields } from "@/lib/domain";

const TODAY = "2026-12-18";
const med: MedicineFields = {
  kind: "medicine",
  name: "Paracetamol",
  ingredient: "Paracetamol",
  strength: "500 mg",
  form: "tablet",
  quantity: 2,
  unitsPerBox: 24,
  expiry: "2028-01-31",
  batch: "",
  packaging: "intact",
  storageOk: true,
  refrigeration: false,
  controlled: "no",
  gtin: null,
};
const cons: ConsumableFields = {
  kind: "consumable",
  category: "wound_care",
  name: "Gauze swabs",
  quantity: 3,
  unit: "pack",
  expiry: "2028-01-31",
  packaging: "sealed",
  storageNotes: "",
  gtin: null,
};

describe("uaeToday and addMonths", () => {
  it("uses the UAE calendar date (UTC+4)", () => {
    expect(uaeToday(new Date("2026-12-18T21:30:00Z"))).toBe("2026-12-19");
    expect(uaeToday(new Date("2026-12-18T19:59:00Z"))).toBe("2026-12-18");
  });
  it("adds calendar months and clamps month ends", () => {
    expect(addMonths("2026-12-18", 6)).toBe("2027-06-18");
    expect(addMonths("2026-08-31", 6)).toBe("2027-02-28");
  });
});

describe("medicine screening", () => {
  it("meets preliminary criteria when every answer is favourable", () => {
    expect(screenItem(med, TODAY)).toEqual({ result: "meets_preliminary", reasons: [], autoFlag: false });
  });
  it("expired, including expiring today", () => {
    expect(screenItem({ ...med, expiry: "2026-12-17" }, TODAY).result).toBe("does_not_meet");
    expect(screenItem({ ...med, expiry: TODAY }, TODAY)).toMatchObject({ result: "does_not_meet", reasons: ["expired"] });
  });
  it("less than six months remaining goes to specialist review; exactly six months meets", () => {
    expect(screenItem({ ...med, expiry: "2027-06-17" }, TODAY)).toMatchObject({ result: "specialist_review", reasons: ["expiry_under_6_months"] });
    expect(screenItem({ ...med, expiry: "2027-06-18" }, TODAY).result).toBe("meets_preliminary");
  });
  it("refrigerated medicines need specialist review", () => {
    expect(screenItem({ ...med, refrigeration: true }, TODAY)).toMatchObject({ result: "specialist_review", reasons: ["refrigeration"] });
  });
  it("controlled medicines do not meet criteria and are flagged; unsure goes to review", () => {
    expect(screenItem({ ...med, controlled: "yes" }, TODAY)).toEqual({ result: "does_not_meet", reasons: ["controlled"], autoFlag: true });
    expect(screenItem({ ...med, controlled: "unsure" }, TODAY)).toMatchObject({ result: "specialist_review", reasons: ["controlled_unsure"] });
  });
  it("opened or partly used does not meet; outer box opened goes to review", () => {
    expect(screenItem({ ...med, packaging: "opened_used" }, TODAY).result).toBe("does_not_meet");
    expect(screenItem({ ...med, packaging: "outer_opened" }, TODAY)).toMatchObject({ result: "specialist_review", reasons: ["outer_opened"] });
  });
  it("uncertain storage goes to review", () => {
    expect(screenItem({ ...med, storageOk: null }, TODAY).reasons).toEqual(["storage_uncertain"]);
    expect(screenItem({ ...med, storageOk: false }, TODAY).result).toBe("specialist_review");
  });
  it("the worst result wins and every reason is listed", () => {
    const r = screenItem({ ...med, refrigeration: true, packaging: "opened_used", expiry: "2027-01-31" }, TODAY);
    expect(r.result).toBe("does_not_meet");
    expect(r.reasons).toEqual(["opened_used", "expiry_under_6_months", "refrigeration"]);
  });
  it("treats a malformed expiry as expired rather than passing it", () => {
    expect(screenItem({ ...med, expiry: "not-a-date" }, TODAY).result).toBe("does_not_meet");
  });
});

describe("consumable screening", () => {
  it("sealed and unexpired meets, pending partner confirmation", () => {
    expect(screenItem(cons, TODAY)).toEqual({ result: "meets_preliminary", reasons: ["partner_confirmation"], autoFlag: false });
  });
  it("items without an expiry date are allowed", () => {
    expect(screenItem({ ...cons, category: "diapers", expiry: null }, TODAY).result).toBe("meets_preliminary");
  });
  it("expired does not meet", () => {
    expect(screenItem({ ...cons, expiry: "2026-01-01" }, TODAY)).toMatchObject({ result: "does_not_meet", reasons: ["expired"] });
  });
  it("unsealed does not meet, with the original-packaging rule for listed categories", () => {
    expect(screenItem({ ...cons, packaging: "unsealed" }, TODAY).reasons).toEqual(["unsealed"]);
    expect(screenItem({ ...cons, category: "syringes", packaging: "unsealed" }, TODAY).reasons).toEqual(["unsealed_original_required"]);
  });
});
