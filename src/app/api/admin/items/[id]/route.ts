import { z } from "zod";
import { getOwner } from "@/lib/server/admin";
import { assertSameOrigin, json, readJson, route } from "@/lib/server/http";
import { changeStatus, getItemDetail, recordOutcome, setFlag } from "@/lib/server/items";
import { withdrawReferral } from "@/lib/server/referrals";
import { forViewer } from "@/lib/server/redact";
import { HttpError, requireRole } from "@/lib/server/session";
import { OUTCOMES, STATUSES } from "@/lib/domain";

export const GET = route(async (_req: Request, ctx: RouteContext<"/api/admin/items/[id]">) => {
  const viewer = await requireRole("admin", "reviewer_demo");
  const { id } = await ctx.params;
  const d = await getItemDetail(id.toUpperCase());
  if (!d) throw new HttpError(404, "not_found");
  return json({ ...forViewer(d, viewer.role), owner: await getOwner(d.item.userId, viewer) });
});

const action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status"), to: z.enum(STATUSES), reason: z.string().max(800).default(""), partnerId: z.string().max(40).default("") }),
  z.object({ action: z.literal("withdraw"), reason: z.string().max(800).default("") }),
  z.object({ action: z.literal("flag"), flagged: z.boolean(), note: z.string().max(400).default("") }),
  z.object({ action: z.literal("outcome"), step: z.enum(OUTCOMES), note: z.string().max(800).default("") }),
]);

export const PATCH = route(async (req: Request, ctx: RouteContext<"/api/admin/items/[id]">) => {
  assertSameOrigin(req);
  const viewer = await requireRole("admin", "reviewer_demo");
  const body = await readJson(req, action);
  const { id } = await ctx.params;
  const ref = id.toUpperCase();
  const d =
    body.action === "status"
      ? await changeStatus(viewer, ref, body.to, { reason: body.reason, partnerId: body.partnerId })
      : body.action === "withdraw"
        ? await withdrawReferral(viewer, ref, body.reason).then(() => getItemDetail(ref))
        : body.action === "flag"
        ? await setFlag(viewer, ref, body.flagged, body.note)
          : await recordOutcome(viewer, ref, body.step, body.note);
  return json(d);
});
