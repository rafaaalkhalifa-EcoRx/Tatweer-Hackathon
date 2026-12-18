import { signIn } from "@/lib/server/auth";
import { assertSameOrigin, clientIp, json, rateLimit, readJson, route } from "@/lib/server/http";
import { signinSchema } from "@/lib/validation";

export const POST = route(async (req: Request) => {
  assertSameOrigin(req);
  await rateLimit(`signin-ip:${clientIp(req)}`, 20, 600);
  const d = await readJson(req, signinSchema);
  await rateLimit(`signin-email:${d.email}`, 8, 900);
  const user = await signIn(d.email, d.password);
  return json({ user });
});
