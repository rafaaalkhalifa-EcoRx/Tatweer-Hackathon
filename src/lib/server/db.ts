import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { mapLegacy } from "../legacy";
import { EMIRATES, type Item } from "../domain";
import type { MedicineRecord } from "../types";
import { demoConsumables } from "./demo-seed";

const URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || "";

export const hasDb = () => Boolean(URL);

let _sql: NeonQueryFunction<false, false> | null = null;
export function sql() {
  if (!URL) throw new Error("DATABASE_URL is not configured");
  if (!_sql) _sql = neon(URL);
  return _sql;
}

let ready: Promise<void> | null = null;
export function ensure() {
  if (!ready)
    ready = bootstrap().catch((e) => {
      ready = null;
      throw e;
    });
  return ready;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function bootstrap() {
  const q = sql();
  await q`CREATE TABLE IF NOT EXISTS erx3_users (
    id text PRIMARY KEY,
    full_name text NOT NULL,
    email text NOT NULL UNIQUE,
    mobile text NOT NULL,
    password_hash text NOT NULL,
    user_type text NOT NULL,
    emirate text NOT NULL,
    area text NOT NULL,
    role text NOT NULL DEFAULT 'user',
    email_verified boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`;
  await q`CREATE TABLE IF NOT EXISTS erx3_sessions (
    id text PRIMARY KEY,
    user_id text NOT NULL REFERENCES erx3_users(id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  await q`CREATE TABLE IF NOT EXISTS erx3_password_resets (
    token_hash text PRIMARY KEY,
    user_id text NOT NULL REFERENCES erx3_users(id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL,
    used_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  await q`CREATE TABLE IF NOT EXISTS erx3_email_tokens (
    token_hash text PRIMARY KEY,
    user_id text NOT NULL REFERENCES erx3_users(id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  await q`CREATE TABLE IF NOT EXISTS erx3_submissions (
    id text PRIMARY KEY,
    user_id text REFERENCES erx3_users(id) ON DELETE SET NULL,
    idempotency_key text,
    declaration_version text NOT NULL DEFAULT 'legacy',
    declared_at timestamptz,
    sample boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  await q`CREATE UNIQUE INDEX IF NOT EXISTS erx3_submissions_idem ON erx3_submissions (user_id, idempotency_key) WHERE idempotency_key IS NOT NULL`;
  await q`CREATE TABLE IF NOT EXISTS erx3_items (
    id text PRIMARY KEY,
    submission_id text NOT NULL REFERENCES erx3_submissions(id) ON DELETE CASCADE,
    user_id text REFERENCES erx3_users(id) ON DELETE SET NULL,
    kind text NOT NULL,
    name text NOT NULL,
    ingredient text NOT NULL DEFAULT '',
    strength text NOT NULL DEFAULT '',
    form text,
    category text,
    quantity integer NOT NULL CHECK (quantity > 0),
    unit text NOT NULL DEFAULT 'box',
    units_per_box integer,
    expiry text,
    batch text NOT NULL DEFAULT '',
    packaging text NOT NULL,
    storage_ok boolean,
    refrigeration boolean,
    controlled text,
    storage_notes text NOT NULL DEFAULT '',
    emirate text NOT NULL,
    area text NOT NULL,
    screening jsonb NOT NULL,
    status text NOT NULL DEFAULT 'submitted',
    decision_reason text NOT NULL DEFAULT '',
    referred_to text NOT NULL DEFAULT '',
    flagged boolean NOT NULL DEFAULT false,
    sample boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`;
  await q`CREATE INDEX IF NOT EXISTS erx3_items_user ON erx3_items (user_id)`;
  await q`CREATE INDEX IF NOT EXISTS erx3_items_status ON erx3_items (status)`;
  await q`CREATE TABLE IF NOT EXISTS erx3_photos (
    id bigserial PRIMARY KEY,
    item_id text NOT NULL REFERENCES erx3_items(id) ON DELETE CASCADE,
    pathname text NOT NULL UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  await q`CREATE TABLE IF NOT EXISTS erx3_events (
    id bigserial PRIMARY KEY,
    item_id text NOT NULL REFERENCES erx3_items(id) ON DELETE CASCADE,
    action text NOT NULL,
    from_value text,
    to_value text,
    note text,
    actor_id text,
    actor_role text NOT NULL,
    at timestamptz NOT NULL DEFAULT now()
  )`;
  await q`CREATE INDEX IF NOT EXISTS erx3_events_item ON erx3_events (item_id, at)`;
  await q`CREATE TABLE IF NOT EXISTS erx3_notifications (
    id bigserial PRIMARY KEY,
    user_id text NOT NULL REFERENCES erx3_users(id) ON DELETE CASCADE,
    item_id text REFERENCES erx3_items(id) ON DELETE CASCADE,
    kind text NOT NULL,
    from_status text,
    to_status text,
    note text,
    read_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  await q`CREATE INDEX IF NOT EXISTS erx3_notifications_user ON erx3_notifications (user_id, created_at DESC)`;
  await q`CREATE TABLE IF NOT EXISTS erx3_outcomes (
    item_id text PRIMARY KEY REFERENCES erx3_items(id) ON DELETE CASCADE,
    received_at timestamptz,
    outcome text,
    outcome_at timestamptz,
    evidence_note text NOT NULL DEFAULT '',
    recorded_by text
  )`;
  await q`CREATE TABLE IF NOT EXISTS erx3_partners (
    id text PRIMARY KEY,
    contact_user_id text UNIQUE REFERENCES erx3_users(id) ON DELETE SET NULL,
    organisation text NOT NULL,
    licence_no text NOT NULL,
    authority text NOT NULL,
    emirates text[] NOT NULL,
    accepts text NOT NULL,
    note text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'pending',
    decision_reason text,
    decided_by text,
    decided_at timestamptz,
    sample boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  await q`CREATE TABLE IF NOT EXISTS erx3_referrals (
    id bigserial PRIMARY KEY,
    item_id text NOT NULL REFERENCES erx3_items(id) ON DELETE CASCADE,
    partner_id text NOT NULL REFERENCES erx3_partners(id) ON DELETE CASCADE,
    status text NOT NULL DEFAULT 'pending',
    reason text,
    created_by text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`;
  await q`ALTER TABLE erx3_referrals ADD COLUMN IF NOT EXISTS responded_at timestamptz`;
  await q`CREATE UNIQUE INDEX IF NOT EXISTS erx3_referrals_active ON erx3_referrals (item_id) WHERE status IN ('pending', 'accepted', 'received')`;
  await q`CREATE INDEX IF NOT EXISTS erx3_referrals_partner ON erx3_referrals (partner_id, updated_at DESC)`;
  await q`CREATE TABLE IF NOT EXISTS erx3_item_gtins (
    item_id text PRIMARY KEY REFERENCES erx3_items(id) ON DELETE CASCADE,
    gtin text NOT NULL
  )`;
  await q`CREATE INDEX IF NOT EXISTS erx3_item_gtins_gtin ON erx3_item_gtins (gtin)`;
  await q`CREATE TABLE IF NOT EXISTS erx3_methods (
    id text PRIMARY KEY,
    indicator text NOT NULL,
    title text NOT NULL,
    unit text NOT NULL,
    outcomes text[] NOT NULL,
    factors jsonb NOT NULL,
    source text NOT NULL,
    source_url text,
    notes text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'draft',
    sample boolean NOT NULL DEFAULT false,
    created_by text,
    created_at timestamptz NOT NULL DEFAULT now(),
    approved_by text,
    approved_at timestamptz
  )`;
  await q`CREATE UNIQUE INDEX IF NOT EXISTS erx3_methods_one_approved ON erx3_methods (indicator) WHERE status = 'approved' AND sample = false`;
  await copyLegacy();
  await seedDemo();
  await seedDemoPartner();
  await seedDemoReferrals();
  await seedDemoMethod();
}

export const DEMO_PARTNER_ID = "PTN-DEMO";

/** One approved demonstration partner with no login, so demo items can be referred. */
async function seedDemoPartner() {
  await sql()`INSERT INTO erx3_partners (id, organisation, licence_no, authority, emirates, accepts, status, sample, decided_at)
    VALUES (${DEMO_PARTNER_ID}, 'EcoRx demonstration partner', 'DEMO', 'other', ${[...EMIRATES]}, 'both', 'approved', true, now())
    ON CONFLICT (id) DO NOTHING`;
}

/**
 * Takes a few demonstration medicines through the whole partner journey once, so the
 * demonstration dashboard shows every stage. Real items are never touched.
 */
async function seedDemoReferrals() {
  const q = sql();
  const done = (await q`SELECT 1 FROM erx3_referrals WHERE partner_id = ${DEMO_PARTNER_ID} LIMIT 1`) as unknown[];
  if (done.length) return;
  const items = (await q`SELECT id FROM erx3_items WHERE sample = true AND kind = 'medicine' AND status = 'eligible_referral' ORDER BY id LIMIT 4`) as { id: string }[];
  const plan = ["recovered", "disposed", "disposed", "accepted"] as const;
  for (const [i, { id }] of items.entries()) {
    const step = plan[i];
    const finished = step !== "accepted";
    await q.transaction([
      q`UPDATE erx3_items SET status = ${finished ? "closed" : "referred"}, referred_to = 'EcoRx demonstration partner', updated_at = now() WHERE id = ${id} AND status = 'eligible_referral'`,
      q`INSERT INTO erx3_referrals (item_id, partner_id, status, responded_at) VALUES (${id}, ${DEMO_PARTNER_ID}, ${step}, now())`,
      q`INSERT INTO erx3_events (item_id, action, from_value, to_value, note, actor_role) VALUES (${id}, 'status_changed', 'eligible_referral', 'referred', 'Demonstration referral', 'admin')`,
      q`INSERT INTO erx3_events (item_id, action, note, actor_role) VALUES (${id}, 'partner_accepted', 'EcoRx demonstration partner', 'partner')`,
      ...(finished
        ? [
            q`INSERT INTO erx3_outcomes (item_id, received_at, outcome, outcome_at, evidence_note) VALUES (${id}, now(), ${step}, now(), 'Demonstration outcome') ON CONFLICT (item_id) DO NOTHING`,
            q`INSERT INTO erx3_events (item_id, action, to_value, actor_role) VALUES (${id}, ${"outcome_" + step}, ${step}, 'partner')`,
            q`INSERT INTO erx3_events (item_id, action, from_value, to_value, actor_role) VALUES (${id}, 'status_changed', 'referred', 'closed', 'partner')`,
          ]
        : []),
    ]);
  }
}

/** A clearly labelled illustrative method, applied only when demonstration data is shown. */
async function seedDemoMethod() {
  const factors = JSON.stringify([
    { scope: "medicine", perPack: 0.05, perUnit: null },
  ]);
  await sql()`INSERT INTO erx3_methods (id, indicator, title, unit, outcomes, factors, source, notes, status, sample, approved_at)
    VALUES ('MTH-DEMO', 'waste_diverted', 'Demonstration: illustrative pack weights', 'kg', ${["recovered", "disposed"]}, ${factors}::jsonb,
      'Illustrative values to show how the calculation works. Not a validated methodology.', '', 'approved', true, now())
    ON CONFLICT (id) DO UPDATE SET factors = EXCLUDED.factors`;
}

/** Brings records from the first version (erx2_*) across. Safe to run repeatedly. */
async function copyLegacy() {
  const q = sql();
  const exists = (await q`SELECT to_regclass('erx2_records') AS t`) as any[];
  if (!exists[0]?.t) return;
  const rows = (await q`SELECT r.* FROM erx2_records r WHERE NOT EXISTS (SELECT 1 FROM erx3_items i WHERE i.id = r.id) LIMIT 500`) as any[];
  for (const row of rows) {
    const rec: MedicineRecord = {
      id: row.id,
      name: row.name,
      category: row.category,
      form: row.form,
      quantity: Number(row.quantity),
      expiry: String(row.expiry).slice(0, 10),
      condition: row.condition,
      packaging: row.packaging,
      emirate: row.emirate,
      area: row.area,
      pathway: row.pathway,
      suggested: row.suggested,
      note: row.note ?? "",
      sample: Boolean(row.sample),
      reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : null,
      createdAt: new Date(row.created_at).toISOString(),
      updatedAt: new Date(row.updated_at).toISOString(),
    };
    const it = mapLegacy(rec);
    const subId = "SUB-L-" + it.id.slice(-6) + "-" + it.id.slice(4, 7);
    await q.transaction([
      q`INSERT INTO erx3_submissions (id, user_id, declaration_version, sample, created_at) VALUES (${subId}, NULL, 'legacy', ${it.sample}, ${it.createdAt}) ON CONFLICT (id) DO NOTHING`,
      insertItemQuery({ ...it, submissionId: subId }),
      q`INSERT INTO erx3_events (item_id, action, from_value, to_value, note, actor_role, at)
        SELECT ${it.id}, CASE WHEN action = 'registered' THEN 'submitted' ELSE 'note' END, from_value, to_value, note, actor, at
        FROM erx2_events WHERE record_id = ${it.id}`,
    ]);
  }
}

async function seedDemo() {
  const q = sql();
  const c = (await q`SELECT count(*)::int AS n FROM erx3_items WHERE sample = true AND kind = 'consumable'`) as any[];
  if (c[0].n > 0) return;
  for (const { submissionId, createdAt, items } of demoConsumables()) {
    await q.transaction([
      q`INSERT INTO erx3_submissions (id, user_id, declaration_version, sample, created_at) VALUES (${submissionId}, NULL, 'demo', true, ${createdAt}) ON CONFLICT (id) DO NOTHING`,
      ...items.map((it) => insertItemQuery(it)),
      ...items.map((it) => q`INSERT INTO erx3_events (item_id, action, to_value, actor_role, at) VALUES (${it.id}, 'submitted', 'submitted', 'user', ${it.createdAt})`),
    ]);
  }
}

/** For seeded and copied records, which may already exist. */
export function insertItemQuery(it: Item) {
  return sql()`INSERT INTO erx3_items (id, submission_id, user_id, kind, name, ingredient, strength, form, category, quantity, unit, units_per_box, expiry, batch, packaging, storage_ok, refrigeration, controlled, storage_notes, emirate, area, screening, status, decision_reason, referred_to, flagged, sample, created_at, updated_at)
    VALUES (${it.id}, ${it.submissionId}, ${it.userId}, ${it.kind}, ${it.name}, ${it.ingredient}, ${it.strength}, ${it.form}, ${it.category}, ${it.quantity}, ${it.unit}, ${it.unitsPerBox}, ${it.expiry}, ${it.batch}, ${it.packaging}, ${it.storageOk}, ${it.refrigeration}, ${it.controlled}, ${it.storageNotes}, ${it.emirate}, ${it.area}, ${JSON.stringify(it.screening)}::jsonb, ${it.status}, ${it.decisionReason}, ${it.referredTo}, ${it.flagged}, ${it.sample}, ${it.createdAt}, ${it.updatedAt})
    ON CONFLICT (id) DO NOTHING`;
}

/** For new submissions: a reference that already exists fails the whole transaction instead of being skipped. */
export function insertNewItemQuery(it: Item) {
  return sql()`INSERT INTO erx3_items (id, submission_id, user_id, kind, name, ingredient, strength, form, category, quantity, unit, units_per_box, expiry, batch, packaging, storage_ok, refrigeration, controlled, storage_notes, emirate, area, screening, status, decision_reason, referred_to, flagged, sample, created_at, updated_at)
    VALUES (${it.id}, ${it.submissionId}, ${it.userId}, ${it.kind}, ${it.name}, ${it.ingredient}, ${it.strength}, ${it.form}, ${it.category}, ${it.quantity}, ${it.unit}, ${it.unitsPerBox}, ${it.expiry}, ${it.batch}, ${it.packaging}, ${it.storageOk}, ${it.refrigeration}, ${it.controlled}, ${it.storageNotes}, ${it.emirate}, ${it.area}, ${JSON.stringify(it.screening)}::jsonb, ${it.status}, ${it.decisionReason}, ${it.referredTo}, ${it.flagged}, ${it.sample}, ${it.createdAt}, ${it.updatedAt})`;
}

const iso = (v: any) => (v instanceof Date ? v.toISOString() : new Date(v).toISOString());

export function rowToItem(r: any): Item {
  return {
    id: r.id,
    submissionId: r.submission_id,
    userId: r.user_id,
    kind: r.kind,
    name: r.name,
    ingredient: r.ingredient,
    strength: r.strength,
    form: r.form,
    category: r.category,
    quantity: Number(r.quantity),
    unit: r.unit,
    unitsPerBox: r.units_per_box == null ? null : Number(r.units_per_box),
    expiry: r.expiry,
    batch: r.batch,
    packaging: r.packaging,
    storageOk: r.storage_ok,
    refrigeration: r.refrigeration,
    controlled: r.controlled,
    storageNotes: r.storage_notes,
    emirate: r.emirate,
    area: r.area,
    screening: typeof r.screening === "string" ? JSON.parse(r.screening) : r.screening,
    status: r.status,
    decisionReason: r.decision_reason,
    referredTo: r.referred_to,
    flagged: Boolean(r.flagged),
    sample: Boolean(r.sample),
    createdAt: iso(r.created_at),
    updatedAt: iso(r.updated_at),
  };
}
export { iso };
