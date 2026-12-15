import { connection } from "next/server";
import { hasDb, listRecords } from "@/lib/db";
import { json } from "@/lib/api";

export async function GET() {
  await connection();
  if (!hasDb()) return json({ ok: true, storage: "browser" });
  try {
    const r = await listRecords();
    return json({ ok: true, storage: "database", records: r.length });
  } catch (e) {
    console.error(e);
    return json({ ok: true, storage: "browser", error: "database_unreachable" });
  }
}
