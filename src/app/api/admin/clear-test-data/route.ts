import { z } from "zod";
import { clearTestData } from "@/lib/server/admin";
import { assertSameOrigin, json, readJson, route } from "@/lib/server/http";
import { HttpError, requireRole } from "@/lib/server/session";
import { clearAllowed } from "@/lib/server/test-data";

export const POST = route(async (req: Request) => {
  assertSameOrigin(req);
  await requireRole("admin");
  if (!clearAllowed()) throw new HttpError(403, "clear_disabled");
  await readJson(req, z.object({ confirm: z.literal("CLEAR") }));
  return json(await clearTestData());
});
