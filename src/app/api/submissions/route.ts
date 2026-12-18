import { assertSameOrigin, json, rateLimit, readJson, route } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";
import { createSubmission } from "@/lib/server/submissions";
import { submissionSchema } from "@/lib/submission-schema";

export const POST = route(async (req: Request) => {
  assertSameOrigin(req);
  const user = await requireUser();
  await rateLimit(`submit:${user.id}`, 20, 3600);
  await rateLimit(`submit-day:${user.id}`, 40, 86400);
  const input = await readJson(req, submissionSchema);
  const r = await createSubmission(user, input);
  return json(r, r.duplicate ? 200 : 201);
});
