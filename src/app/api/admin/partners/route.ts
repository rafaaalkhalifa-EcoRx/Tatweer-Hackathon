import { connection } from "next/server";
import { json, route } from "@/lib/server/http";
import { listPartners } from "@/lib/server/partners";
import { requireRole } from "@/lib/server/session";

export const GET = route(async () => {
  await connection();
  const viewer = await requireRole("admin", "reviewer_demo");
  const all = await listPartners();
  // The demo reviewer only ever refers demonstration items, so sees only the demonstration partner.
  const partners = viewer.role === "admin" ? all : all.filter((p) => p.sample).map((p) => ({ ...p, contactName: null, contactEmail: null }));
  return json({ partners });
});
