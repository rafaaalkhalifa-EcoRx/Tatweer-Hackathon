import { z } from "zod";
import { verifyEmailToken } from "@/lib/server/auth";
import { assertSameOrigin, clientIp, json, rateLimit, readJson, route } from "@/lib/server/http";

export const POST = route(async (req: Request) => {
  assertSameOrigin(req);
  await rateLimit(`verify:${clientIp(req)}`, 20, 3600);
  const { token } = await readJson(req, z.object({ token: z.string().min(20).max(100) }));
  return json({ ok: await verifyEmailToken(token) });
});
