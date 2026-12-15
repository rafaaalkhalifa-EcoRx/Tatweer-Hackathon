import "server-only";
import { neon } from "@neondatabase/serverless";
import { buildSeed } from "./seed";
import type { MedicineRecord, Pathway, RecordEvent } from "./types";

const URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL || "";

export const hasDb = () => Boolean(URL);

type Sql = ReturnType<typeof neon>;
let _sql: Sql | null = null;
let ready: Promise<void> | null = null;

function sql(): Sql {
  if (!_sql) _sql = neon(URL);
  return _sql;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function rowToRecord(r: any): MedicineRecord {
  const iso = (v: any) => (v instanceof Date ? v.toISOString() : v ? new Date(v).toISOString() : null);
  return {
    id: r.id,
    name: r.name,
    category: r.category,
    form: r.form,
    quantity: Number(r.quantity),
    expiry: typeof r.expiry === "string" ? r.expiry.slice(0, 10) : new Date(r.expiry).toISOString().slice(0, 10),
    condition: r.condition,
    packaging: r.packaging,
    emirate: r.emirate,
    area: r.area,
    pathway: r.pathway,
    suggested: r.suggested,
    note: r.note ?? "",
    sample: Boolean(r.sample),
    reviewedAt: iso(r.reviewed_at),
    createdAt: iso(r.created_at)!,
    updatedAt: iso(r.updated_at)!,
  };
}

function rowToEvent(r: any): RecordEvent {
  return {
    id: Number(r.id),
    recordId: r.record_id,
    action: r.action,
    from: r.from_value,
    to: r.to_value,
    note: r.note,
    actor: r.actor,
    at: new Date(r.at).toISOString(),
  };
}

async function init() {
  const q = sql();
  await q`CREATE TABLE IF NOT EXISTS erx2_records (
    id text PRIMARY KEY,
    name text NOT NULL,
    category text NOT NULL,
    form text NOT NULL,
    quantity integer NOT NULL CHECK (quantity > 0),
    expiry text NOT NULL,
    condition text NOT NULL,
    packaging text NOT NULL,
    emirate text NOT NULL,
    area text NOT NULL,
    pathway text NOT NULL,
    suggested text NOT NULL,
    note text NOT NULL DEFAULT '',
    sample boolean NOT NULL DEFAULT false,
    reviewed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`;
  await q`CREATE TABLE IF NOT EXISTS erx2_events (
    id bigserial PRIMARY KEY,
    record_id text NOT NULL REFERENCES erx2_records(id) ON DELETE CASCADE,
    action text NOT NULL,
    from_value text,
    to_value text,
    note text,
    actor text NOT NULL,
    at timestamptz NOT NULL DEFAULT now()
  )`;
  const c = (await q`SELECT count(*)::int AS n FROM erx2_records`) as any[];
  if (c[0].n === 0) await seed();
  await carryOver();
}

/** Records submitted before multi-emirate support were all in Al Dhafra, Abu Dhabi. Copy them across once. */
async function carryOver() {
  const q = sql();
  const old = (await q`SELECT to_regclass('erx_records') AS t`) as any[];
  if (!old[0]?.t) return;
  const moved = (await q`INSERT INTO erx2_records (id,name,category,form,quantity,expiry,condition,packaging,emirate,area,pathway,suggested,note,sample,reviewed_at,created_at,updated_at)
    SELECT id,name,category,form,quantity,expiry,condition,packaging,'abu_dhabi',area,pathway,suggested,note,sample,reviewed_at,created_at,updated_at
    FROM erx_records WHERE sample = false
    ON CONFLICT (id) DO NOTHING RETURNING id`) as any[];
  for (const m of moved) {
    await q`INSERT INTO erx2_events (record_id,action,from_value,to_value,note,actor,at)
      SELECT record_id,action,from_value,to_value,note,actor,at FROM erx_events WHERE record_id = ${m.id}`;
  }
}

async function seed() {
  const q = sql();
  const { records, events } = buildSeed();
  for (const r of records) {
    await q`INSERT INTO erx2_records (id,name,category,form,quantity,expiry,condition,packaging,emirate,area,pathway,suggested,note,sample,reviewed_at,created_at,updated_at)
      VALUES (${r.id},${r.name},${r.category},${r.form},${r.quantity},${r.expiry},${r.condition},${r.packaging},${r.emirate},${r.area},${r.pathway},${r.suggested},${r.note},true,${r.reviewedAt},${r.createdAt},${r.updatedAt})
      ON CONFLICT (id) DO NOTHING`;
  }
  for (const e of events) {
    await q`INSERT INTO erx2_events (record_id,action,from_value,to_value,note,actor,at)
      VALUES (${e.recordId},${e.action},${e.from},${e.to},${e.note},${e.actor},${e.at})`;
  }
}

async function ensure() {
  if (!ready) ready = init().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

export async function listRecords(): Promise<MedicineRecord[]> {
  await ensure();
  const rows = (await sql()`SELECT * FROM erx2_records ORDER BY created_at DESC LIMIT 2000`) as any[];
  return rows.map(rowToRecord);
}

export async function getRecord(id: string) {
  await ensure();
  const rows = (await sql()`SELECT * FROM erx2_records WHERE id = ${id}`) as any[];
  if (!rows.length) return null;
  const ev = (await sql()`SELECT * FROM erx2_events WHERE record_id = ${id} ORDER BY at ASC, id ASC`) as any[];
  return { record: rowToRecord(rows[0]), events: ev.map(rowToEvent) };
}

export async function insertRecord(r: MedicineRecord) {
  await ensure();
  await sql()`INSERT INTO erx2_records (id,name,category,form,quantity,expiry,condition,packaging,emirate,area,pathway,suggested,note,sample,reviewed_at,created_at,updated_at)
    VALUES (${r.id},${r.name},${r.category},${r.form},${r.quantity},${r.expiry},${r.condition},${r.packaging},${r.emirate},${r.area},${r.pathway},${r.suggested},'',false,NULL,${r.createdAt},${r.updatedAt})`;
  await sql()`INSERT INTO erx2_events (record_id,action,from_value,to_value,note,actor,at)
    VALUES (${r.id},'registered',NULL,'assessment',NULL,'resident',${r.createdAt})`;
  return r;
}

export async function updatePathway(id: string, pathway: Pathway, note: string) {
  await ensure();
  const cur = (await sql()`SELECT pathway FROM erx2_records WHERE id = ${id}`) as any[];
  if (!cur.length) return null;
  const from = cur[0].pathway as string;
  await sql()`UPDATE erx2_records SET pathway = ${pathway}, note = ${note}, reviewed_at = now(), updated_at = now() WHERE id = ${id}`;
  await sql()`INSERT INTO erx2_events (record_id,action,from_value,to_value,note,actor)
    VALUES (${id}, ${from === pathway ? "note_added" : "pathway_changed"}, ${from}, ${pathway}, ${note || null}, 'admin')`;
  return getRecord(id);
}

export async function resetDemo() {
  await ensure();
  await sql()`DELETE FROM erx2_records`;
  await seed();
}
