import { connection } from "next/server";
import { gtinSuggestion } from "@/lib/server/gtin";
import { json, rateLimit, route } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";

export const GET = route(async (_req: Request, ctx: RouteContext<"/api/gtin/[code]">) => {
  await connection();
  const user = await requireUser();
  await rateLimit(`gtin:${user.id}`, 120, 3600);
  const { code } = await ctx.params;
  return json({ suggestion: await gtinSuggestion(code) });
});
