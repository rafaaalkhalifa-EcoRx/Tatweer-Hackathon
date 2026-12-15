import type { NextRequest } from "next/server";
import { z } from "zod";
import { getRecord, hasDb, updatePathway } from "@/lib/db";
import { isAdmin, json } from "@/lib/api";
import { PATHWAYS } from "@/lib/types";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/records/[id]">) {
  if (!hasDb()) return json({ error: "no_database" }, 503);
  const { id } = await ctx.params;
  const r = await getRecord(id.toUpperCase());
  if (!r) return json({ error: "not_found" }, 404);
  return json(r);
}

const patchSchema = z.object({
  pathway: z.enum(PATHWAYS),
  note: z.string().max(400).default(""),
});

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/records/[id]">) {
  if (!hasDb()) return json({ error: "no_database" }, 503);
  if (!isAdmin(req)) return json({ error: "forbidden" }, 403);
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "validation" }, 422);
  const { id } = await ctx.params;
  const r = await updatePathway(id.toUpperCase(), parsed.data.pathway, parsed.data.note.trim());
  if (!r) return json({ error: "not_found" }, 404);
  return json(r);
}
