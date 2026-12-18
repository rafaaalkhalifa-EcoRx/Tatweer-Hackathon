import { connection } from "next/server";
import { z } from "zod";
import { assertSameOrigin, json, readJson, route } from "@/lib/server/http";
import { listNotifications, markRead } from "@/lib/server/notifications";
import { requireUser } from "@/lib/server/session";

export const GET = route(async () => {
  await connection();
  const user = await requireUser();
  return json(await listNotifications(user.id));
});

const body = z.object({ ids: z.union([z.literal("all"), z.array(z.number().int().positive()).max(200)]) });

export const POST = route(async (req: Request) => {
  assertSameOrigin(req);
  const user = await requireUser();
  const { ids } = await readJson(req, body);
  await markRead(user.id, ids);
  return json({ ok: true });
});
