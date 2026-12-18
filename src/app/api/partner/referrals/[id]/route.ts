import { connection } from "next/server";
import { z } from "zod";
import { assertSameOrigin, json, readJson, route } from "@/lib/server/http";
import { getReferralFor, partnerAct } from "@/lib/server/referrals";
import { requireUser } from "@/lib/server/session";

export const GET = route(async (_req: Request, ctx: RouteContext<"/api/partner/referrals/[id]">) => {
  await connection();
  const user = await requireUser();
  const { id } = await ctx.params;
  const r = await getReferralFor(user, id.toUpperCase());
  return r ? json(r) : json({ error: "not_found" }, 404);
});

const body = z.object({ to: z.enum(["accepted", "declined", "received", "recovered", "disposed"]), note: z.string().max(500).default("") });

export const PATCH = route(async (req: Request, ctx: RouteContext<"/api/partner/referrals/[id]">) => {
  assertSameOrigin(req);
  const user = await requireUser();
  const b = await readJson(req, body);
  const { id } = await ctx.params;
  return json(await partnerAct(user, id.toUpperCase(), b.to, b.note));
});
