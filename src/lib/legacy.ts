import type { Item, ReasonCode, Screening, Status } from "./domain";
import type { MedicineRecord } from "./types";

const STATUS: Record<MedicineRecord["pathway"], Status> = {
  assessment: "under_assessment",
  recovery: "eligible_referral",
  disposal: "not_eligible",
};

/** Converts a record from the first version of the platform into an item of the current model. */
export function mapLegacy(r: MedicineRecord): Omit<Item, "submissionId"> {
  const reasons: ReasonCode[] = [];
  if (r.condition === "expired") reasons.push("expired");
  if (r.condition === "damaged") reasons.push("legacy_damaged");
  const screening: Screening = reasons.length
    ? { result: "does_not_meet", reasons, autoFlag: false }
    : { result: r.packaging === "opened" ? "does_not_meet" : "meets_preliminary", reasons: r.packaging === "opened" ? ["opened_used"] : [], autoFlag: false };
  const status = STATUS[r.pathway];
  const decisionReason = r.note.trim() || (status === "not_eligible" ? "Directed to authorised safe disposal" : "");
  return {
    id: r.id,
    userId: null,
    kind: "medicine",
    name: r.name,
    ingredient: "",
    strength: "",
    form: r.form,
    category: null,
    quantity: r.quantity,
    unit: "box",
    unitsPerBox: null,
    expiry: r.expiry,
    batch: "",
    packaging: r.packaging === "sealed" ? "intact" : "opened_used",
    storageOk: null,
    refrigeration: null,
    controlled: null,
    storageNotes: "",
    emirate: r.emirate,
    area: r.area,
    screening,
    status,
    decisionReason,
    referredTo: "",
    flagged: false,
    sample: r.sample,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}
