import { sendVerification } from "@/lib/server/auth";
import { assertSameOrigin, json, rateLimit, route } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";

export const POST = route(async (req: Request) => {
  assertSameOrigin(req);
  const user = await requireUser();
  await rateLimit(`resend:${user.id}`, 3, 3600);
  return json({ result: await sendVerification(user) });
});
