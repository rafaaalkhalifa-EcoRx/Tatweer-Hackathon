import type { ConsPackaging, ConsumableCategory, Controlled, ItemInput, MedPackaging, QuantityUnit } from "@/lib/domain";
import { itemSchema } from "@/lib/submission-schema";
import type { Form } from "@/lib/types";

export interface PhotoRef {
  pathname: string;
  preview: string;
}

export interface MedDraft {
  kind: "medicine";
  key: string;
  name: string;
  ingredient: string;
  fromList: boolean;
  strength: string;
  strengthOther: boolean;
  form: Form | "";
  quantity: string;
  unitsPerBox: string;
  expiry: string;
  batch: string;
  packaging: MedPackaging | "";
  storage: "" | "yes" | "no" | "unsure";
  refrigeration: "" | "yes" | "no";
  controlled: Controlled | "";
  photos: PhotoRef[];
  /** From a scanned pack code. */
  gtin?: string | null;
}

export interface ConsDraft {
  kind: "consumable";
  key: string;
  category: ConsumableCategory | "";
  name: string;
  quantity: string;
  unit: QuantityUnit;
  expiry: string;
  noExpiry: boolean;
  packaging: ConsPackaging | "";
  storageNotes: string;
  photos: PhotoRef[];
  gtin?: string | null;
}

export type Draft = MedDraft | ConsDraft;

const key = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Math.random()).slice(2));

export const emptyMedicine = (): MedDraft => ({
  kind: "medicine",
  key: key(),
  name: "",
  ingredient: "",
  fromList: false,
  strength: "",
  strengthOther: false,
  form: "",
  quantity: "1",
  unitsPerBox: "",
  expiry: "",
  batch: "",
  packaging: "",
  storage: "",
  refrigeration: "",
  controlled: "",
  photos: [],
});

export const emptyConsumable = (): ConsDraft => ({
  kind: "consumable",
  key: key(),
  category: "",
  name: "",
  quantity: "1",
  unit: "box",
  expiry: "",
  noExpiry: false,
  packaging: "",
  storageNotes: "",
  photos: [],
});

/** Builds the API payload from a draft. Returns field errors keyed by draft field name. */
export function toInput(d: Draft): { input: ItemInput | null; errors: Record<string, string> } {
  const raw =
    d.kind === "medicine"
      ? {
          kind: "medicine",
          name: d.name,
          ingredient: d.ingredient,
          strength: d.strength,
          form: d.form || undefined,
          quantity: d.quantity,
          unitsPerBox: d.unitsPerBox.trim() ? d.unitsPerBox : null,
          expiry: d.expiry,
          batch: d.batch,
          packaging: d.packaging || undefined,
          storageOk: d.storage === "yes" ? true : d.storage === "no" ? false : d.storage === "unsure" ? null : undefined,
          refrigeration: d.refrigeration === "yes" ? true : d.refrigeration === "no" ? false : undefined,
          controlled: d.controlled || undefined,
          gtin: d.gtin ?? null,
        }
      : {
          kind: "consumable",
          category: d.category || undefined,
          name: d.name,
          quantity: d.quantity,
          unit: d.unit,
          expiry: d.noExpiry ? null : d.expiry,
          packaging: d.packaging || undefined,
          storageNotes: d.storageNotes,
          gtin: d.gtin ?? null,
        };
  const r = itemSchema.safeParse(raw);
  if (r.success) return { input: r.data as ItemInput, errors: {} };
  const errors: Record<string, string> = {};
  for (const i of r.error.issues) {
    const k = String(i.path[0] ?? "form");
    const field = k === "storageOk" ? "storage" : k;
    if (errors[field]) continue;
    errors[field] =
      i.message === "personal_data"
        ? "personal_data"
        : field === "name"
          ? "name"
          : field === "quantity" || field === "unitsPerBox"
            ? "quantity"
            : field === "expiry"
              ? "date"
              : field === "batch"
                ? "batch"
                : ["packaging", "storage", "refrigeration", "controlled", "form", "category"].includes(field)
                  ? "choose"
                  : "required";
  }
  return { input: null, errors };
}

/** Keeps digits only, converting Arabic-Indic digits to ASCII. */
export function toDigits(v: string): string {
  return v.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace(/\D/g, "");
}

/** Drafts saved in the session keep photo paths but not blob previews, which die with the page. */
export function restoreDrafts(items: Draft[]): Draft[] {
  return items.map((d) => ({ ...d, photos: (d.photos ?? []).map((p) => ({ ...p, preview: "" })) }));
}
