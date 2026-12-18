import { EMIRATES, type Area, type Emirate, type Form } from "./types";

export { EMIRATES };
export type { Area, Emirate, Form };

export const USER_TYPES = ["individual", "healthcare_org", "charity_partner"] as const;
export type UserType = (typeof USER_TYPES)[number];

export const ROLES = ["user", "partner", "admin", "reviewer_demo"] as const;
export type Role = (typeof ROLES)[number];

export const ITEM_KINDS = ["medicine", "consumable"] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

export const STATUSES = [
  "submitted",
  "under_assessment",
  "info_required",
  "eligible_referral",
  "referred",
  "not_eligible",
  "closed",
] as const;
export type Status = (typeof STATUSES)[number];

export const MED_PACKAGING = ["intact", "outer_opened", "opened_used"] as const;
export type MedPackaging = (typeof MED_PACKAGING)[number];

export const CONS_PACKAGING = ["sealed", "unsealed"] as const;
export type ConsPackaging = (typeof CONS_PACKAGING)[number];

export const CONTROLLED = ["yes", "no", "unsure"] as const;
export type Controlled = (typeof CONTROLLED)[number];

export const QUANTITY_UNITS = ["box", "pack", "unit"] as const;
export type QuantityUnit = (typeof QUANTITY_UNITS)[number];

export const CONSUMABLE_CATEGORIES = [
  "oxygen_therapy",
  "tracheostomy",
  "catheterization",
  "diabetes_care",
  "wound_care",
  "surgical",
  "ostomy",
  "syringes",
  "urine_collectors",
  "diapers",
  "underpads",
  "other_consumable",
] as const;
export type ConsumableCategory = (typeof CONSUMABLE_CATEGORIES)[number];

/** These must be sealed in their original packaging (brief §2B). */
export const MUST_BE_SEALED_ORIGINAL: readonly ConsumableCategory[] = ["syringes", "urine_collectors", "diapers", "underpads"];

export const SCREENING_RESULTS = ["meets_preliminary", "specialist_review", "does_not_meet"] as const;
export type ScreeningResult = (typeof SCREENING_RESULTS)[number];

export const REASON_CODES = [
  "expired",
  "expiry_under_6_months",
  "refrigeration",
  "controlled",
  "controlled_unsure",
  "opened_used",
  "outer_opened",
  "storage_uncertain",
  "unsealed",
  "unsealed_original_required",
  "partner_confirmation",
  "legacy_damaged",
] as const;
export type ReasonCode = (typeof REASON_CODES)[number];

export interface Screening {
  result: ScreeningResult;
  reasons: ReasonCode[];
  autoFlag: boolean;
}

export interface MedicineFields {
  kind: "medicine";
  name: string;
  ingredient: string;
  strength: string;
  form: Form;
  quantity: number;
  unitsPerBox: number | null;
  expiry: string; // YYYY-MM-DD
  batch: string;
  packaging: MedPackaging;
  storageOk: boolean | null;
  refrigeration: boolean;
  controlled: Controlled;
  gtin: string | null;
}

export interface ConsumableFields {
  kind: "consumable";
  category: ConsumableCategory;
  name: string;
  quantity: number;
  unit: QuantityUnit;
  expiry: string | null;
  packaging: ConsPackaging;
  storageNotes: string;
  gtin: string | null;
}

export type ItemInput = MedicineFields | ConsumableFields;

export interface Item {
  id: string;
  submissionId: string;
  userId: string | null;
  kind: ItemKind;
  name: string;
  ingredient: string;
  strength: string;
  form: Form | null;
  category: ConsumableCategory | null;
  quantity: number;
  unit: QuantityUnit;
  unitsPerBox: number | null;
  expiry: string | null;
  batch: string;
  packaging: MedPackaging | ConsPackaging;
  storageOk: boolean | null;
  refrigeration: boolean | null;
  controlled: Controlled | null;
  storageNotes: string;
  emirate: Emirate;
  area: Area;
  screening: Screening;
  status: Status;
  decisionReason: string;
  referredTo: string;
  flagged: boolean;
  sample: boolean;
  createdAt: string;
  updatedAt: string;
}

export const OUTCOMES = ["received", "recovered", "disposed"] as const;
export type Outcome = (typeof OUTCOMES)[number];
