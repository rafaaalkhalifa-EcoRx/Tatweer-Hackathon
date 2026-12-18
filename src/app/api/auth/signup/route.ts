import { signUp } from "@/lib/server/auth";
import { assertSameOrigin, clientIp, json, rateLimit, readJson, route } from "@/lib/server/http";
import { signupSchema } from "@/lib/validation";

export const POST = route(async (req: Request) => {
  assertSameOrigin(req);
  await rateLimit(`signup:${clientIp(req)}`, 5, 3600);
  const d = await readJson(req, signupSchema);
  const user = await signUp(d);
  return json({ user }, 201);
});
