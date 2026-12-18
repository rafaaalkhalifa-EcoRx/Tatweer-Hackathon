import "server-only";
import { randomInt } from "node:crypto";
import type { Role } from "../domain";
import type { Method, MethodInput, MethodStatus } from "../methods";
import { ensure, iso, sql } from "./db";
import { HttpError } from "./session";

type Viewer = { id: string; role: Role };
export type MethodRecord = Method & { notes: string; createdAt: string };

/* eslint-disable @typescript-eslint/no-explicit-any */
const rowToMethod = (r: any): MethodRecord => ({
  id: r.id,
  indicator: r.indicator,
  title: r.title,
  unit: r.unit,
  outcomes: r.outcomes,
  factors: r.factors,
  source: r.source,
  sourceUrl: r.source_url,
  notes: r.notes,
  status: r.status,
  sample: r.sample,
  approvedAt: r.approved_at ? iso(r.approved_at) : null,
  createdAt: iso(r.created_at),
});

export async function listMethods(): Promise<MethodRecord[]> {
  await ensure();
  const rows = (await sql()`SELECT * FROM erx3_methods ORDER BY CASE status WHEN 'approved' THEN 0 WHEN 'draft' THEN 1 ELSE 2 END, created_at DESC`) as any[];
  return rows.map(rowToMethod);
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export async function createMethod(actor: Viewer, m: MethodInput): Promise<MethodRecord> {
  if (actor.role !== "admin") throw new HttpError(403, "forbidden");
  await ensure();
  const id = "MTH-" + Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  const rows = (await sql()`INSERT INTO erx3_methods (id, indicator, title, unit, outcomes, factors, source, source_url, notes, created_by)
    VALUES (${id}, ${m.indicator}, ${m.title}, ${m.unit}, ${m.outcomes}, ${JSON.stringify(m.factors)}::jsonb, ${m.source}, ${m.sourceUrl}, ${m.notes}, ${actor.id})
    RETURNING *`) as any[];
  return rowToMethod(rows[0]);
}

const MOVES: Record<MethodStatus, MethodStatus[]> = { draft: ["approved", "retired"], approved: ["retired"], retired: [] };

/** Approving a method retires the one it replaces, so each indicator has at most one approved method. */
export async function setMethodStatus(actor: Viewer, id: string, to: MethodStatus): Promise<MethodRecord> {
  if (actor.role !== "admin") throw new HttpError(403, "forbidden");
  await ensure();
  const rows = (await sql()`SELECT * FROM erx3_methods WHERE id = ${id}`) as any[];
  if (!rows.length || rows[0].sample) throw new HttpError(404, "not_found");
  const m = rowToMethod(rows[0]);
  if (!MOVES[m.status].includes(to)) throw new HttpError(409, "invalid_transition");
  const q = sql();
  if (to === "approved") {
    let updated: any[];
    try {
      [, updated] = (await q.transaction([
      q`UPDATE erx3_methods SET status = 'retired' WHERE indicator = ${m.indicator} AND status = 'approved' AND sample = false AND id <> ${id}
        AND EXISTS (SELECT 1 FROM erx3_methods d WHERE d.id = ${id} AND d.status = 'draft')`,
      q`UPDATE erx3_methods SET status = 'approved', approved_by = ${actor.id}, approved_at = now() WHERE id = ${id} AND status = 'draft' RETURNING *`,
      ])) as any[][];
    } catch (e) {
      // Another admin approved a method for this indicator at the same moment.
      if ((e as { code?: string }).code === "23505") throw new HttpError(409, "changed_meanwhile");
      throw e;
    }
    if (!updated.length) throw new HttpError(409, "changed_meanwhile");
    return rowToMethod(updated[0]);
  }
  const updated = (await q`UPDATE erx3_methods SET status = ${to} WHERE id = ${id} AND status = ${m.status} RETURNING *`) as any[];
  if (!updated.length) throw new HttpError(409, "changed_meanwhile");
  return rowToMethod(updated[0]);
}
