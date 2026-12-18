import { requestReset } from "@/lib/server/auth";
import { assertSameOrigin, clientIp, json, rateLimit, readJson, route } from "@/lib/server/http";
import { forgotSchema } from "@/lib/validation";

export const POST = route(async (req: Request) => {
  assertSameOrigin(req);
  await rateLimit(`forgot-ip:${clientIp(req)}`, 10, 3600);
  const { email } = await readJson(req, forgotSchema);
  await rateLimit(`forgot-email:${email}`, 3, 3600);
  await requestReset(email);
  return json({ ok: true });
});
