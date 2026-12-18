import "server-only";
import type { ConsumableCategory, Item, Status } from "../domain";
import type { Area, Emirate } from "../types";

type Row = [ConsumableCategory, string, number, "box" | "pack" | "unit", string | null, "sealed" | "unsealed", Emirate, Area, Status, number];

// category, product, qty, unit, expiry, packaging, emirate, area, status, days ago
const ROWS: Row[] = [
  ["diabetes_care", "Blood glucose test strips", 4, "box", "2027-11-30", "sealed", "abu_dhabi", "madinat_zayed", "eligible_referral", 24],
  ["diapers", "Adult diapers, size L", 3, "pack", null, "sealed", "abu_dhabi", "ruwais", "referred", 21],
  ["syringes", "Insulin syringes 1 ml", 2, "box", "2028-03-31", "sealed", "dubai", "al_barsha", "under_assessment", 17],
  ["wound_care", "Sterile gauze swabs 10 x 10 cm", 6, "pack", "2027-06-30", "sealed", "sharjah", "sharjah_city", "submitted", 12],
  ["underpads", "Disposable underpads 60 x 90 cm", 1, "pack", null, "unsealed", "abu_dhabi", "ghayathi", "not_eligible", 10],
  ["urine_collectors", "Urine collection bags 2 L", 5, "unit", "2027-08-31", "sealed", "ajman", "ajman_city", "info_required", 8],
  ["oxygen_therapy", "Nasal oxygen cannula, adult", 10, "unit", "2028-01-31", "sealed", "abu_dhabi", "liwa", "under_assessment", 6],
  ["catheterization", "Foley catheter 16 Fr", 3, "unit", "2027-12-31", "sealed", "ras_al_khaimah", "rak_city", "submitted", 3],
  ["ostomy", "Ostomy pouches, drainable", 2, "box", "2027-10-31", "sealed", "fujairah", "fujairah_city", "submitted", 2],
  ["surgical", "Examination gloves, nitrile M", 4, "box", "2026-10-31", "sealed", "dubai", "deira", "not_eligible", 1],
];

const CODE: Record<Emirate, string> = { abu_dhabi: "AUH", dubai: "DXB", sharjah: "SHJ", ajman: "AJM", umm_al_quwain: "UAQ", ras_al_khaimah: "RAK", fujairah: "FUJ" };

export function demoConsumables(now = new Date()): { submissionId: string; createdAt: string; items: Item[] }[] {
  return ROWS.map((r, i) => {
    const [category, name, quantity, unit, expiry, packaging, emirate, area, status, ago] = r;
    const at = new Date(now.getTime() - ago * 86400000 - i * 3600000).toISOString();
    const id = `ERX-${CODE[emirate]}-DC${String(i + 1).padStart(4, "0")}`;
    const submissionId = `SUB-DEMO-C${String(i + 1).padStart(3, "0")}`;
    const expired = expiry !== null && expiry < now.toISOString().slice(0, 10);
    const unsealed = packaging === "unsealed";
    const reasons = [
      ...(expired ? (["expired"] as const) : []),
      ...(unsealed ? (["unsealed_original_required"] as const) : []),
    ];
    const item: Item = {
      id,
      submissionId,
      userId: null,
      kind: "consumable",
      name,
      ingredient: "",
      strength: "",
      form: null,
      category,
      quantity,
      unit,
      unitsPerBox: null,
      expiry,
      batch: "",
      packaging,
      storageOk: null,
      refrigeration: null,
      controlled: null,
      storageNotes: "",
      emirate,
      area,
      screening: reasons.length
        ? { result: "does_not_meet", reasons: [...reasons], autoFlag: false }
        : { result: "meets_preliminary", reasons: ["partner_confirmation"], autoFlag: false },
      status,
      decisionReason:
        status === "not_eligible" ? (expired ? "Expired product" : "Packaging opened") : status === "info_required" ? "Please add a photo of the batch label" : "",
      referredTo: status === "referred" ? "Partner organisation (demonstration)" : "",
      flagged: false,
      sample: true,
      createdAt: at,
      updatedAt: at,
    };
    return { submissionId, createdAt: at, items: [item] };
  });
}
