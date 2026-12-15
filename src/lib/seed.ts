import { makeId, suggestPathway } from "./rules";
import { EMIRATE_AREAS, type Area, type Category, type Condition, type Emirate, type Form, type MedicineRecord, type RecordEvent } from "./types";

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CATALOG: [string, Category, Form][] = [
  ["Paracetamol 500 mg", "analgesic", "tablet"],
  ["Ibuprofen 400 mg", "analgesic", "tablet"],
  ["Amoxicillin 500 mg", "anti_infective", "capsule"],
  ["Azithromycin 250 mg", "anti_infective", "tablet"],
  ["Metformin 500 mg", "diabetes", "tablet"],
  ["Gliclazide MR 30 mg", "diabetes", "tablet"],
  ["Insulin glargine pen", "diabetes", "injection_pen"],
  ["Amlodipine 5 mg", "cardiovascular", "tablet"],
  ["Atorvastatin 20 mg", "cardiovascular", "tablet"],
  ["Bisoprolol 5 mg", "cardiovascular", "tablet"],
  ["Losartan 50 mg", "cardiovascular", "tablet"],
  ["Salbutamol 100 mcg inhaler", "respiratory", "inhaler"],
  ["Montelukast 10 mg", "respiratory", "tablet"],
  ["Dextromethorphan cough syrup", "respiratory", "oral_liquid"],
  ["Omeprazole 20 mg", "gastro", "capsule"],
  ["Oral rehydration salts", "gastro", "sachet"],
  ["Cetirizine 10 mg", "allergy", "tablet"],
  ["Loratadine 10 mg", "allergy", "tablet"],
  ["Vitamin D3 1000 IU", "vitamins", "capsule"],
  ["Folic acid 5 mg", "vitamins", "tablet"],
  ["Hydrocortisone 1% cream", "dermatological", "cream"],
  ["Lubricating eye drops", "other", "drops"],
  ["Sertraline 50 mg", "neuro", "tablet"],
  ["Levetiracetam 500 mg", "neuro", "tablet"],
];

// Al Dhafra is the pilot region, so Abu Dhabi carries the most sample records.
const EMIRATE_W: [Emirate, number][] = [
  ["abu_dhabi", 14],
  ["dubai", 7],
  ["sharjah", 5],
  ["ajman", 2],
  ["ras_al_khaimah", 2],
  ["fujairah", 2],
  ["umm_al_quwain", 1],
];
const ABU_DHABI_W: [Area, number][] = [
  ["madinat_zayed", 5],
  ["ruwais", 4],
  ["ghayathi", 3],
  ["liwa", 2],
  ["mirfa", 2],
  ["dhannah", 1],
  ["sila", 1],
  ["delma", 1],
  ["abu_dhabi_city", 3],
  ["al_ain", 2],
];

function pickW<T>(rand: () => number, items: [T, number][]): T {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let x = rand() * total;
  for (const [v, w] of items) {
    x -= w;
    if (x <= 0) return v;
  }
  return items[0][0];
}

export function buildSeed(now = new Date(), count = 40): { records: MedicineRecord[]; events: RecordEvent[] } {
  const rand = mulberry32(20261215);
  const records: MedicineRecord[] = [];
  const events: RecordEvent[] = [];
  let ev = 1;
  for (let i = 0; i < count; i++) {
    const [name, category, form] = CATALOG[Math.floor(rand() * CATALOG.length)];
    const condition = pickW<Condition>(rand, [
      ["unused", 6],
      ["expired", 3],
      ["damaged", 1],
    ]);
    const daysAgo = Math.floor(rand() * 27) + 1;
    const created = new Date(now.getTime() - daysAgo * 86400000 - Math.floor(rand() * 36e6));
    const expiryOffset =
      condition === "expired" ? -Math.floor(rand() * 300) - 5 : Math.floor(rand() * 700) + 20;
    const expiry = new Date(now.getTime() + expiryOffset * 86400000).toISOString().slice(0, 10);
    const packaging = rand() < 0.78 ? "sealed" : "opened";
    const quantity = form === "oral_liquid" || form === "cream" || form === "inhaler" || form === "injection_pen"
      ? 1 + Math.floor(rand() * 3)
      : [10, 14, 20, 28, 30, 56][Math.floor(rand() * 6)];
    const s = suggestPathway({ condition, packaging, form, expiry }, created);
    const reviewed = rand() < 0.62;
    let pathway = s.pathway;
    if (!reviewed) pathway = "assessment";
    else if (rand() < 0.12 && s.pathway === "recovery") pathway = "assessment";
    const reviewedAt = reviewed
      ? new Date(created.getTime() + (1 + Math.floor(rand() * 3)) * 86400000).toISOString()
      : null;
    const emirate = pickW(rand, EMIRATE_W);
    const list = EMIRATE_AREAS[emirate] as readonly Area[];
    const area: Area = emirate === "abu_dhabi" ? pickW(rand, ABU_DHABI_W) : list[Math.floor(rand() * list.length)];
    const id = makeId(emirate, rand);
    const createdAt = created.toISOString();
    records.push({
      id,
      name,
      category,
      form,
      quantity,
      expiry,
      condition,
      packaging,
      emirate,
      area,
      pathway,
      suggested: s.pathway,
      note: reviewed ? "Demonstration review." : "",
      sample: true,
      reviewedAt,
      createdAt,
      updatedAt: reviewedAt ?? createdAt,
    });
    events.push({ id: ev++, recordId: id, action: "registered", from: null, to: "assessment", note: null, actor: "resident", at: createdAt });
    if (reviewed && reviewedAt)
      events.push({ id: ev++, recordId: id, action: "pathway_changed", from: "assessment", to: pathway, note: "Demonstration review.", actor: "demo-admin", at: reviewedAt });
  }
  records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { records, events };
}
