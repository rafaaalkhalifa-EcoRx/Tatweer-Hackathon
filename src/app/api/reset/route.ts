import { hasDb, resetDemo } from "@/lib/db";
import { isAdmin, json } from "@/lib/api";

export async function POST(req: Request) {
  if (!hasDb()) return json({ error: "no_database" }, 503);
  if (!isAdmin(req)) return json({ error: "forbidden" }, 403);
  await resetDemo();
  return json({ ok: true });
}
