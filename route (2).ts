import { connection } from "next/server";
import { hasDb, insertRecord, listRecords } from "@/lib/db";
import { json, rateLimited } from "@/lib/api";
import { daysUntil, looksPersonal, makeId, newRecordSchema, suggestPathway } from "@/lib/rules";
import type { MedicineRecord } from "@/lib/types";

export async function GET() {
  await connection();
  if (!hasDb()) return json({ error: "no_database" }, 503);
  return json({ records: await listRecords() });
}

export async function POST(req: Request) {
  if (!hasDb()) return json({ error: "no_database" }, 503);
  if (rateLimited(req)) return json({ error: "rate_limited" }, 429);
  const body = await req.json().catch(() => null);
  const parsed = newRecordSchema.safeParse(body);
  if (!parsed.success) return json({ error: "validation", issues: parsed.error.issues.map((i) => i.path.join(".")) }, 422);
  const d = parsed.data;
  if (looksPersonal(d.name)) return json({ error: "personal_data" }, 422);
  if (d.condition === "unused" && daysUntil(d.expiry) <= 0) return json({ error: "expiry_mismatch" }, 422);
  const now = new Date().toISOString();
  const rec: MedicineRecord = {
    ...d,
    id: makeId(d.emirate),
    pathway: "assessment",
    suggested: suggestPathway(d).pathway,
    note: "",
    sample: false,
    reviewedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  await insertRecord(rec);
  return json({ record: rec }, 201);
}
