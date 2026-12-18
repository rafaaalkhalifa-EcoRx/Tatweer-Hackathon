import { gtinValid } from "./gs1";
import { z } from "zod";
import { CONS_PACKAGING, CONSUMABLE_CATEGORIES, CONTROLLED, MED_PACKAGING, QUANTITY_UNITS } from "./domain";
import { AREAS, EMIRATES, EMIRATE_AREAS, FORMS } from "./types";

export const DECLARATION_VERSION = "2026-12";

/** Words that suggest personal or prescription details were typed into a product field. */
const PERSONAL_WORDS = /(@|patient|prescri|مريض|وصفة)/i;
const UNIT_AFTER = /^\s*(iu|mg|mcg|µg|g|ml|l|units?|unit|tabs?|caps?|وحدة|ملغ|مل)\b/i;

/** Normalises Arabic-Indic and Persian digits so numbers are checked the same way in any script. */
export function latinDigits(v: string) {
  return v.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

/** True when the text contains an email, a phone-length number or prescription words. Doses and strengths are allowed. */
export function looksPersonal(raw: string) {
  const v = latinDigits(raw);
  if (PERSONAL_WORDS.test(v)) return true;
  for (const m of v.matchAll(/\+?\d[\d\s-]*\d/g)) {
    const digits = m[0].replace(/\D/g, "").length;
    if (digits >= 9 && !UNIT_AFTER.test(v.slice(m.index + m[0].length))) return true;
  }
  return false;
}

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((v) => !looksPersonal(v), { message: "personal_data" });

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => {
    const d = new Date(v + "T00:00:00Z");
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v && v >= "2000-01-01" && v <= "2100-12-31";
  }, { message: "date" });

/** GTIN read from the pack code; kept only when the check digit is right. */
const gtin = z.string().regex(/^\d{14}$/).refine(gtinValid, { message: "gtin" }).nullable().default(null);

export const medicineSchema = z.object({
  kind: z.literal("medicine"),
  name: text(120).pipe(z.string().min(2)),
  ingredient: text(160).default(""),
  strength: text(60).default(""),
  form: z.enum(FORMS),
  quantity: z.coerce.number().int().min(1).max(500),
  unitsPerBox: z.coerce.number().int().min(1).max(10000).nullable().default(null),
  expiry: date,
  batch: z.string().trim().max(40).regex(/^[\p{L}\p{N} ./-]*$/u).default(""),
  packaging: z.enum(MED_PACKAGING),
  storageOk: z.boolean().nullable(),
  refrigeration: z.boolean(),
  controlled: z.enum(CONTROLLED),
  gtin,
});

export const consumableSchema = z.object({
  kind: z.literal("consumable"),
  category: z.enum(CONSUMABLE_CATEGORIES),
  name: text(120).pipe(z.string().min(2)),
  quantity: z.coerce.number().int().min(1).max(1000),
  unit: z.enum(QUANTITY_UNITS),
  expiry: date.nullable(),
  packaging: z.enum(CONS_PACKAGING),
  storageNotes: text(300).default(""),
  gtin,
});

export const itemSchema = z.discriminatedUnion("kind", [medicineSchema, consumableSchema]);

export const submissionSchema = z
  .object({
    items: z.array(itemSchema).min(1).max(20),
    idempotencyKey: z.string().min(8).max(64).regex(/^[A-Za-z0-9-]+$/),
    declarationVersion: z.literal(DECLARATION_VERSION),
    accepted: z.literal(true),
    emirate: z.enum(EMIRATES),
    area: z.enum(AREAS),
    /** Photo pathnames per item, in the same order as items. */
    photos: z.array(z.array(z.string().max(200)).max(4)).max(20).default([]),
  })
  .refine((d) => d.photos.length === 0 || d.photos.length === d.items.length, { path: ["photos"], message: "photos" })
  .refine((d) => d.area === "other" || (EMIRATE_AREAS[d.emirate] as readonly string[]).includes(d.area), { path: ["area"], message: "area" });

export type SubmissionInput = z.infer<typeof submissionSchema>;
