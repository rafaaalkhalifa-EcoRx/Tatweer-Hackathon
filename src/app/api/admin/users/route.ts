import { connection } from "next/server";
import { json, route } from "@/lib/server/http";
import { requireRole } from "@/lib/server/session";
import { listUsers } from "@/lib/server/users";

export const GET = route(async () => {
  await connection();
  await requireRole("admin");
  return json({ users: await listUsers() });
});
