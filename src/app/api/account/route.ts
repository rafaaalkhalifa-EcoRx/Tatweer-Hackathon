import { assertSameOrigin, json, readJson, route } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";
import { updateProfile } from "@/lib/server/users";
import { profileSchema } from "@/lib/validation";

export const PATCH = route(async (req: Request) => {
  assertSameOrigin(req);
  const user = await requireUser();
  const d = await readJson(req, profileSchema);
  return json({ user: await updateProfile(user.id, d) });
});
