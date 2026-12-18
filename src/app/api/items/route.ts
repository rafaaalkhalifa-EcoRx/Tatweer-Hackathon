import { connection } from "next/server";
import { json, route } from "@/lib/server/http";
import { listMyItems } from "@/lib/server/items";
import { requireUser } from "@/lib/server/session";

export const GET = route(async () => {
  await connection();
  const user = await requireUser();
  return json({ items: await listMyItems(user.id) });
});
