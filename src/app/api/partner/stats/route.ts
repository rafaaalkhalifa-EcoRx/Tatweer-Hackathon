import { connection } from "next/server";
import { json, route } from "@/lib/server/http";
import { partnerStatsFor } from "@/lib/server/referrals";
import { requireUser } from "@/lib/server/session";

export const GET = route(async () => {
  await connection();
  const user = await requireUser();
  const stats = await partnerStatsFor(user);
  return stats ? json(stats) : json({ error: "not_found" }, 404);
});
