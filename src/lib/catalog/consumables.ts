import { CONSUMABLE_CATEGORIES, MUST_BE_SEALED_ORIGINAL, type ConsumableCategory } from "../domain";
import { normalize } from "./medicines";

export interface ConsumableEntry {
  key: ConsumableCategory;
  en: string;
  ar: string;
  /** Examples shown under the choice and used for search. */
  examples: { en: string; ar: string };
  /** Brief: syringes, urine collectors, diapers and underpads must be sealed in original packaging. */
  mustBeSealedOriginal: boolean;
  /** Whether products in this category normally carry an expiry date. */
  usuallyExpires: boolean;
}

const DATA: Record<ConsumableCategory, Omit<ConsumableEntry, "key" | "mustBeSealedOriginal">> = {
  oxygen_therapy: { en: "Oxygen therapy supplies", ar: "مستلزمات العلاج بالأكسجين", examples: { en: "Nasal cannulas, masks, tubing", ar: "قنيات أنفية، أقنعة، أنابيب" }, usuallyExpires: true },
  tracheostomy: { en: "Tracheostomy supplies", ar: "مستلزمات فغر الرغامى", examples: { en: "Tubes, inner cannulas, ties, filters", ar: "أنابيب، قنيات داخلية، أربطة، فلاتر" }, usuallyExpires: true },
  catheterization: { en: "Catheterization supplies", ar: "مستلزمات القسطرة", examples: { en: "Urinary catheters, kits", ar: "قساطر بولية، أطقم قسطرة" }, usuallyExpires: true },
  diabetes_care: { en: "Diabetes care supplies", ar: "مستلزمات رعاية السكري", examples: { en: "Test strips, lancets, pen needles", ar: "شرائط فحص، وخّازات، إبر أقلام" }, usuallyExpires: true },
  wound_care: { en: "Wound care and bandaging materials", ar: "مواد العناية بالجروح والضمادات", examples: { en: "Dressings, gauze, bandages, tape", ar: "ضمادات، شاش، أربطة، لاصق طبي" }, usuallyExpires: true },
  surgical: { en: "Surgical consumables", ar: "مستهلكات جراحية", examples: { en: "Gloves, drapes, swabs", ar: "قفازات، أغطية، مسحات" }, usuallyExpires: true },
  ostomy: { en: "Ostomy products", ar: "منتجات الفغرة", examples: { en: "Pouches, base plates, accessories", ar: "أكياس، قواعد لاصقة، ملحقات" }, usuallyExpires: true },
  syringes: { en: "Syringes", ar: "محاقن", examples: { en: "Hypodermic and insulin syringes", ar: "محاقن عادية ومحاقن إنسولين" }, usuallyExpires: true },
  urine_collectors: { en: "Urine collectors", ar: "أكياس جمع البول", examples: { en: "Drainage and leg bags", ar: "أكياس تصريف وأكياس ساق" }, usuallyExpires: true },
  diapers: { en: "Diapers", ar: "حفاضات", examples: { en: "Adult and child diapers, pull-ups", ar: "حفاضات للكبار والأطفال" }, usuallyExpires: false },
  underpads: { en: "Underpads", ar: "مفارش طبية", examples: { en: "Disposable bed underpads", ar: "مفارش سرير تُستخدم مرة واحدة" }, usuallyExpires: false },
  other_consumable: { en: "Other medical consumables", ar: "مستهلكات طبية أخرى", examples: { en: "Anything not listed above", ar: "أي منتج غير مذكور أعلاه" }, usuallyExpires: true },
};

export const CONSUMABLES: ConsumableEntry[] = CONSUMABLE_CATEGORIES.map((key) => ({
  key,
  ...DATA[key],
  mustBeSealedOriginal: MUST_BE_SEALED_ORIGINAL.includes(key),
}));

const INDEX = CONSUMABLES.map((c) => ({ c, text: normalize(`${c.en} ${c.ar} ${c.examples.en} ${c.examples.ar}`) }));

export function searchConsumables(query: string): ConsumableEntry[] {
  const q = normalize(query);
  if (!q) return CONSUMABLES;
  return INDEX.filter(({ text }) => text.includes(q))
    .sort((a, b) => Number(normalize(b.c.en).startsWith(q) || normalize(b.c.ar).startsWith(q)) - Number(normalize(a.c.en).startsWith(q) || normalize(a.c.ar).startsWith(q)))
    .map(({ c }) => c);
}
