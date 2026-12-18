import { createResetLink } from "@/lib/server/auth";
import { assertSameOrigin, json, route } from "@/lib/server/http";
import { HttpError, requireRole } from "@/lib/server/session";
import { getUser } from "@/lib/server/users";

/** One-time link (24 h) the admin passes to the person through a channel they already use. */
export const POST = route(async (req: Request, ctx: RouteContext<"/api/admin/users/[id]/reset-link">) => {
  assertSameOrigin(req);
  await requireRole("admin");
  const { id } = await ctx.params;
  const user = await getUser(id);
  if (!user) throw new HttpError(404, "not_found");
  return json({ url: await createResetLink(user.id, 24 * 60), email: user.email });
});
