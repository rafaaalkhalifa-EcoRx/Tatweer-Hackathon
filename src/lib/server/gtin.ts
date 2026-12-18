import "server-only";
import { gtinValid } from "../gs1";
import { ensure, sql } from "./db";

export interface GtinSuggestion {
  kind: "medicine" | "consumable";
  name: string;
  strength: string;
  form: string | null;
  category: string | null;
}

/**
 * The product most often registered with this pack code. Reviewed items count before
 * unreviewed ones, and demonstration items never count. Only product details, never who.
 */
export async function gtinSuggestion(gtin: string): Promise<GtinSuggestion | null> {
  if (!/^\d{14}$/.test(gtin) || !gtinValid(gtin)) return null;
  await ensure();
  const rows = (await sql()`SELECT i.kind, i.name, i.strength, i.form, i.category,
      count(*) FILTER (WHERE i.status <> 'submitted') AS reviewed, count(*) AS total
    FROM erx3_item_gtins g JOIN erx3_items i ON i.id = g.item_id
    WHERE g.gtin = ${gtin} AND i.sample = false
    GROUP BY i.kind, i.name, i.strength, i.form, i.category
    ORDER BY reviewed DESC, total DESC, i.name LIMIT 1`) as { kind: GtinSuggestion["kind"]; name: string; strength: string; form: string | null; category: string | null }[];
  if (!rows.length) return null;
  const r = rows[0];
  return { kind: r.kind, name: r.name, strength: r.strength, form: r.form, category: r.category };
}
