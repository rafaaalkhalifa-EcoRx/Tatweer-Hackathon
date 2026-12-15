"use client";
import { buildSeed } from "./seed";
import { daysUntil, looksPersonal, makeId, newRecordSchema, suggestPathway } from "./rules";
import type { MedicineRecord, NewRecordInput, Pathway, RecordEvent } from "./types";

export type Storage = "database" | "browser";
export const DEMO_PASSCODE = "dhafra2026";

let storagePromise: Promise<Storage> | null = null;
export function getStorage(): Promise<Storage> {
  if (!storagePromise)
    storagePromise = fetch("/api/health", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => (d.storage === "database" ? "database" : "browser") as Storage)
      .catch(() => "browser" as Storage);
  return storagePromise;
}

/* ---------- browser storage (fallback when no database is configured) ---------- */
const KEY = "ecorx.v2";
interface LocalDB {
  records: MedicineRecord[];
  events: RecordEvent[];
}
function load(): LocalDB {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const s = buildSeed();
  save(s);
  return s;
}
function save(db: LocalDB) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {}
}

/* ---------- unified API ---------- */
export class RepoError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

export const changed = () => window.dispatchEvent(new Event("erx:changed"));

export async function listRecords(): Promise<MedicineRecord[]> {
  if ((await getStorage()) === "database") {
    const r = await fetch("/api/records", { cache: "no-store" });
    if (!r.ok) throw new RepoError("load_failed");
    return (await r.json()).records;
  }
  return load().records;
}

export async function getRecord(id: string): Promise<{ record: MedicineRecord; events: RecordEvent[] } | null> {
  const key = id.trim().toUpperCase();
  if ((await getStorage()) === "database") {
    const r = await fetch(`/api/records/${encodeURIComponent(key)}`, { cache: "no-store" });
    if (r.status === 404) return null;
    if (!r.ok) throw new RepoError("load_failed");
    return r.json();
  }
  const db = load();
  const record = db.records.find((x) => x.id === key);
  if (!record) return null;
  return { record, events: db.events.filter((e) => e.recordId === key).sort((a, b) => a.at.localeCompare(b.at)) };
}

export async function createRecord(input: NewRecordInput): Promise<MedicineRecord> {
  const parsed = newRecordSchema.safeParse(input);
  if (!parsed.success) throw new RepoError("validation");
  if (looksPersonal(input.name)) throw new RepoError("personal_data");
  if (input.condition === "unused" && daysUntil(input.expiry) <= 0) throw new RepoError("expiry_mismatch");
  if ((await getStorage()) === "database") {
    const r = await fetch("/api/records", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new RepoError(d.error || "save_failed");
    changed();
    return d.record;
  }
  const db = load();
  const now = new Date().toISOString();
  const rec: MedicineRecord = {
    ...parsed.data,
    id: makeId(parsed.data.emirate),
    pathway: "assessment",
    suggested: suggestPathway(parsed.data).pathway,
    note: "",
    sample: false,
    reviewedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  db.records.unshift(rec);
  db.events.push({ id: crypto.randomUUID(), recordId: rec.id, action: "registered", from: null, to: "assessment", note: null, actor: "resident", at: now });
  save(db);
  changed();
  return rec;
}

export async function setPathway(id: string, pathway: Pathway, note: string, passcode: string) {
  if ((await getStorage()) === "database") {
    const r = await fetch(`/api/records/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", "x-admin-key": passcode },
      body: JSON.stringify({ pathway, note }),
    });
    if (r.status === 403) throw new RepoError("forbidden");
    if (!r.ok) throw new RepoError("save_failed");
    changed();
    return r.json();
  }
  if (passcode !== DEMO_PASSCODE) throw new RepoError("forbidden");
  const db = load();
  const rec = db.records.find((x) => x.id === id);
  if (!rec) throw new RepoError("not_found");
  const from = rec.pathway;
  const now = new Date().toISOString();
  rec.pathway = pathway;
  rec.note = note.trim();
  rec.reviewedAt = now;
  rec.updatedAt = now;
  db.events.push({
    id: crypto.randomUUID(),
    recordId: id,
    action: from === pathway ? "note_added" : "pathway_changed",
    from,
    to: pathway,
    note: note.trim() || null,
    actor: "admin",
    at: now,
  });
  save(db);
  changed();
}

export async function resetDemo(passcode: string) {
  if ((await getStorage()) === "database") {
    const r = await fetch("/api/reset", { method: "POST", headers: { "x-admin-key": passcode } });
    if (!r.ok) throw new RepoError(r.status === 403 ? "forbidden" : "save_failed");
  } else {
    if (passcode !== DEMO_PASSCODE) throw new RepoError("forbidden");
    localStorage.removeItem(KEY);
    load();
  }
  changed();
}
