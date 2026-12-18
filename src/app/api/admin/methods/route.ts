import { connection } from "next/server";
import { methodSchema } from "@/lib/methods";
import { assertSameOrigin, json, readJson, route } from "@/lib/server/http";
import { createMethod, listMethods } from "@/lib/server/methods";
import { requireRole } from "@/lib/server/session";

export const GET = route(async () => {
  await connection();
  await requireRole("admin");
  return json({ methods: await listMethods() });
});

export const POST = route(async (req: Request) => {
  assertSameOrigin(req);
  const user = await requireRole("admin");
  const m = await readJson(req, methodSchema);
  return json({ method: await createMethod(user, m) }, 201);
});
