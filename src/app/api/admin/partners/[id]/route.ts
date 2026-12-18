import { z } from "zod";
import { PARTNER_STATUSES } from "@/lib/partners";
import { assertSameOrigin, json, readJson, route } from "@/lib/server/http";
import { decidePartner } from "@/lib/server/partners";
import { requireRole } from "@/lib/server/session";

const body = z.object({ to: z.enum(PARTNER_STATUSES), reason: z.string().max(500).default("") });

export const PATCH = route(async (req: Request, ctx: RouteContext<"/api/admin/partners/[id]">) => {
  assertSameOrigin(req);
  const viewer = await requireRole("admin");
  const b = await readJson(req, body);
  const { id } = await ctx.params;
  return json({ partner: await decidePartner(viewer, id.toUpperCase(), b.to, b.reason) });
});
