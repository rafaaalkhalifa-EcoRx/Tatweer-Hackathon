import { resetPassword } from "@/lib/server/auth";
import { assertSameOrigin, clientIp, json, rateLimit, readJson, route } from "@/lib/server/http";
import { resetSchema } from "@/lib/validation";

export const POST = route(async (req: Request) => {
  assertSameOrigin(req);
  await rateLimit(`reset:${clientIp(req)}`, 10, 3600);
  const d = await readJson(req, resetSchema);
  await resetPassword(d.token, d.password);
  return json({ ok: true });
});
