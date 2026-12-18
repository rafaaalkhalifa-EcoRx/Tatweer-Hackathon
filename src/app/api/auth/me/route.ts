import { connection } from "next/server";
import { json, route } from "@/lib/server/http";
import { currentUser } from "@/lib/server/session";
import { mailEnabled } from "@/lib/server/mail";

export const GET = route(async () => {
  await connection();
  return json({ user: await currentUser(), mail: mailEnabled() });
});
