import { connection } from "next/server";
import { listAdminItems } from "@/lib/server/admin";
import { json, route } from "@/lib/server/http";
import { requireRole } from "@/lib/server/session";

export const GET = route(async () => {
  await connection();
  const viewer = await requireRole("admin", "reviewer_demo");
  return json({ items: await listAdminItems(viewer), role: viewer.role });
});
