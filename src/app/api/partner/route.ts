import { connection } from "next/server";
import { partnerApplicationSchema } from "@/lib/partners";
import { assertSameOrigin, json, rateLimit, readJson, route } from "@/lib/server/http";
import { applyAsPartner, partnerForUser } from "@/lib/server/partners";
import { requireUser } from "@/lib/server/session";

export const GET = route(async () => {
  await connection();
  const user = await requireUser();
  return json({ partner: await partnerForUser(user.id) });
});

export const POST = route(async (req: Request) => {
  assertSameOrigin(req);
  const user = await requireUser();
  await rateLimit(`partner-apply:${user.id}`, 5, 3600);
  const a = await readJson(req, partnerApplicationSchema);
  return json({ partner: await applyAsPartner(user, a) }, 201);
});
