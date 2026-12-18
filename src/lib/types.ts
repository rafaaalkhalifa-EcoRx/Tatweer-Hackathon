export const CATEGORIES = [
  "analgesic",
  "anti_infective",
  "cardiovascular",
  "diabetes",
  "respiratory",
  "gastro",
  "allergy",
  "vitamins",
  "dermatological",
  "neuro",
  "other",
] as const;

export const FORMS = [
  "tablet",
  "capsule",
  "oral_liquid",
  "cream",
  "inhaler",
  "drops",
  "injection_pen",
  "sachet",
  "other",
] as const;

export const CONDITIONS = ["unused", "expired", "damaged"] as const;
export const PACKAGING = ["sealed", "opened"] as const;
export const PATHWAYS = ["assessment", "recovery", "disposal"] as const;

export const EMIRATES = ["abu_dhabi", "dubai", "sharjah", "ajman", "umm_al_quwain", "ras_al_khaimah", "fujairah"] as const;

/** Areas per emirate. Al Dhafra towns sit under Abu Dhabi as their own group. */
export const EMIRATE_AREAS = {
  abu_dhabi: ["abu_dhabi_city", "al_ain", "madinat_zayed", "ruwais", "ghayathi", "liwa", "mirfa", "sila", "delma", "dhannah"],
  dubai: ["deira", "bur_dubai", "jumeirah", "al_barsha", "jebel_ali", "hatta"],
  sharjah: ["sharjah_city", "khor_fakkan", "kalba", "dibba_al_hisn", "al_dhaid"],
  ajman: ["ajman_city", "masfout", "manama"],
  umm_al_quwain: ["uaq_city", "falaj_al_mualla"],
  ras_al_khaimah: ["rak_city", "al_jazirah_al_hamra", "al_rams"],
  fujairah: ["fujairah_city", "dibba_al_fujairah", "masafi"],
} as const;

export const DHAFRA_AREAS = ["madinat_zayed", "ruwais", "ghayathi", "liwa", "mirfa", "sila", "delma", "dhannah"] as const;

export const AREAS = [
  "abu_dhabi_city", "al_ain", "madinat_zayed", "ruwais", "ghayathi", "liwa", "mirfa", "sila", "delma", "dhannah",
  "deira", "bur_dubai", "jumeirah", "al_barsha", "jebel_ali", "hatta",
  "sharjah_city", "khor_fakkan", "kalba", "dibba_al_hisn", "al_dhaid",
  "ajman_city", "masfout", "manama",
  "uaq_city", "falaj_al_mualla",
  "rak_city", "al_jazirah_al_hamra", "al_rams",
  "fujairah_city", "dibba_al_fujairah", "masafi",
  "other",
] as const;

export type Category = (typeof CATEGORIES)[number];
export type Form = (typeof FORMS)[number];
export type Condition = (typeof CONDITIONS)[number];
export type Packaging = (typeof PACKAGING)[number];
export type Pathway = (typeof PATHWAYS)[number];
export type Area = (typeof AREAS)[number];
export type Emirate = (typeof EMIRATES)[number];

export interface MedicineRecord {
  id: string;
  name: string;
  category: Category;
  form: Form;
  quantity: number;
  expiry: string; // YYYY-MM-DD
  condition: Condition;
  packaging: Packaging;
  emirate: Emirate;
  area: Area;
  pathway: Pathway;
  suggested: Pathway;
  note: string;
  sample: boolean;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RecordEvent {
  id: number | string;
  recordId: string;
  action: "registered" | "pathway_changed" | "note_added";
  from: string | null;
  to: string | null;
  note: string | null;
  actor: string;
  at: string;
}

export interface NewRecordInput {
  name: string;
  category: Category;
  form: Form;
  quantity: number;
  expiry: string;
  condition: Condition;
  packaging: Packaging;
  emirate: Emirate;
  area: Area;
}
