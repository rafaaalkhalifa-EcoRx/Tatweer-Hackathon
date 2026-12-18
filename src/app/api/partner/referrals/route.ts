import { connection } from "next/server";
import { json, route } from "@/lib/server/http";
import { listReferralsFor } from "@/lib/server/referrals";
import { requireUser } from "@/lib/server/session";

export const GET = route(async () => {
  await connection();
  const user = await requireUser();
  return json({ referrals: await listReferralsFor(user) });
});
