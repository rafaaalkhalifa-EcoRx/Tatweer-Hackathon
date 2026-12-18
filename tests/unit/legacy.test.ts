import { describe, expect, it } from "vitest";
import { mapLegacy } from "@/lib/legacy";
import type { MedicineRecord } from "@/lib/types";

const base: MedicineRecord = {
  id: "ERX-AUH-ABC234",
  name: "Paracetamol 500 mg",
  category: "analgesic",
  form: "tablet",
  quantity: 3,
  expiry: "2027-09-30",
  condition: "unused",
  packaging: "sealed",
  emirate: "abu_dhabi",
  area: "madinat_zayed",
  pathway: "assessment",
  suggested: "recovery",
  note: "",
  sample: false,
  reviewedAt: null,
  createdAt: "2026-12-10T10:00:00.000Z",
  updatedAt: "2026-12-10T10:00:00.000Z",
};

describe("mapLegacy", () => {
  it("maps pathways to the new statuses", () => {
    expect(mapLegacy({ ...base, pathway: "assessment" }).status).toBe("under_assessment");
    expect(mapLegacy({ ...base, pathway: "recovery" }).status).toBe("eligible_referral");
    const d = mapLegacy({ ...base, pathway: "disposal" });
    expect(d.status).toBe("not_eligible");
    expect(d.decisionReason).toBe("Directed to authorised safe disposal");
  });

  it("maps packaging and keeps identity fields", () => {
    expect(mapLegacy(base).packaging).toBe("intact");
    expect(mapLegacy({ ...base, packaging: "opened" }).packaging).toBe("opened_used");
    const m = mapLegacy(base);
    expect(m).toMatchObject({ id: "ERX-AUH-ABC234", kind: "medicine", name: "Paracetamol 500 mg", quantity: 3, unit: "box", sample: false, userId: null });
  });

  it("records expired and damaged conditions as screening reasons", () => {
    expect(mapLegacy({ ...base, condition: "expired" }).screening).toEqual({ result: "does_not_meet", reasons: ["expired"], autoFlag: false });
    expect(mapLegacy({ ...base, condition: "damaged" }).screening.reasons).toContain("legacy_damaged");
  });

  it("keeps the admin note as the decision reason when present", () => {
    expect(mapLegacy({ ...base, note: "Sealed and valid" }).decisionReason).toBe("Sealed and valid");
  });
});
