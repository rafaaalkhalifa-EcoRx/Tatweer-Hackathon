import { z } from "zod";
import { METHOD_STATUSES } from "@/lib/methods";
import { assertSameOrigin, json, readJson, route } from "@/lib/server/http";
import { setMethodStatus } from "@/lib/server/methods";
import { requireRole } from "@/lib/server/session";

const body = z.object({ to: z.enum(METHOD_STATUSES) });

export const PATCH = route(async (req: Request, ctx: RouteContext<"/api/admin/methods/[id]">) => {
  assertSameOrigin(req);
  const user = await requireRole("admin");
  const b = await readJson(req, body);
  const { id } = await ctx.params;
  return json({ method: await setMethodStatus(user, id.toUpperCase(), b.to) });
});
