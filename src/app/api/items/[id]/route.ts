import { z } from "zod";
import { getItemFor, replyToRequest } from "@/lib/server/items";
import { assertSameOrigin, json, rateLimit, readJson, route } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";

export const GET = route(async (_req: Request, ctx: RouteContext<"/api/items/[id]">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const d = await getItemFor(user, id.toUpperCase());
  return d ? json(d) : json({ error: "not_found" }, 404);
});

const replySchema = z.object({ note: z.string().trim().min(2).max(600) });

export const POST = route(async (req: Request, ctx: RouteContext<"/api/items/[id]">) => {
  assertSameOrigin(req);
  const user = await requireUser();
  await rateLimit(`reply:${user.id}`, 20, 3600);
  const { note } = await readJson(req, replySchema);
  const { id } = await ctx.params;
  await replyToRequest(user, id.toUpperCase(), note);
  return json({ ok: true });
});
