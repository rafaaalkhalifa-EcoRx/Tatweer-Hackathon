import { changePassword } from "@/lib/server/auth";
import { assertSameOrigin, json, rateLimit, readJson, route } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";
import { changePasswordSchema } from "@/lib/validation";

export const POST = route(async (req: Request) => {
  assertSameOrigin(req);
  const user = await requireUser();
  await rateLimit(`chpw:${user.id}`, 5, 900);
  const d = await readJson(req, changePasswordSchema);
  await changePassword(user.id, d.current, d.password);
  return json({ ok: true });
});
