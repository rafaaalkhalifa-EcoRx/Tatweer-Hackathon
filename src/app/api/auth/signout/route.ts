import { assertSameOrigin, json, route } from "@/lib/server/http";
import { destroySession } from "@/lib/server/session";

export const POST = route(async (req: Request) => {
  assertSameOrigin(req);
  await destroySession();
  return json({ ok: true });
});
