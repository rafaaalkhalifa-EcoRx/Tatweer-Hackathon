import "server-only";
import { computeImpact, type ImpactRow, type ImpactStats } from "../impact";
import { ensure, iso, sql } from "./db";
import { listMethods } from "./methods";
import type { Emirate } from "../types";

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function impactStats(includeDemo: boolean, emirate?: Emirate): Promise<ImpactStats> {
  await ensure();
  const rows = (await sql()`SELECT i.kind, i.name, i.category, i.emirate, i.area, i.status, i.quantity, i.unit, i.sample, i.created_at,
      (SELECT min(e.at) FROM erx3_events e WHERE e.item_id = i.id AND e.to_value = 'referred') AS referred_at,
      (SELECT min(e.at) FROM erx3_events e WHERE e.item_id = i.id AND e.action = 'partner_accepted') AS accepted_at,
      o.received_at, o.outcome, o.outcome_at
    FROM erx3_items i LEFT JOIN erx3_outcomes o ON o.item_id = i.id`) as any[];
  const data: ImpactRow[] = rows.map((r) => ({
    kind: r.kind,
    name: r.name,
    category: r.category,
    emirate: r.emirate,
    area: r.area,
    status: r.status,
    quantity: Number(r.quantity),
    unit: r.unit,
    sample: Boolean(r.sample),
    createdAt: iso(r.created_at),
    referredAt: r.referred_at ? iso(r.referred_at) : null,
    acceptedAt: r.accepted_at ? iso(r.accepted_at) : null,
    receivedAt: r.received_at ? iso(r.received_at) : null,
    outcome: r.outcome,
    outcomeAt: r.outcome_at ? iso(r.outcome_at) : null,
  }));
  return computeImpact(data, { includeDemo, emirate, methods: await listMethods() });
}
