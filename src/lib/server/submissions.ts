import "server-only";
import { randomInt } from "node:crypto";
import type { Item } from "../domain";
import { makeId } from "../rules";
import { screenItem } from "../screening";
import type { SubmissionInput } from "../submission-schema";
import { ownsUpload } from "../photo-rules";
import { HttpError } from "./session";
import { ensure, insertNewItemQuery, sql } from "./db";
import type { User } from "./users";

const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const code = (n: number) => Array.from({ length: n }, () => ALPH[randomInt(ALPH.length)]).join("");
const secureRand = () => randomInt(1_000_000) / 1_000_000;

/* eslint-disable @typescript-eslint/no-explicit-any */
async function existing(userId: string, key: string) {
  const rows = (await sql()`SELECT s.id, array_agg(i.id ORDER BY i.created_at, i.id) AS items
    FROM erx3_submissions s JOIN erx3_items i ON i.submission_id = s.id
    WHERE s.user_id = ${userId} AND s.idempotency_key = ${key} GROUP BY s.id`) as any[];
  return rows.length ? { submissionId: rows[0].id as string, itemIds: rows[0].items as string[], duplicate: true } : null;
}

/**
 * Saves a submission and its items in one transaction. Screening is always
 * recomputed here; whatever the browser showed is ignored.
 */
export async function createSubmission(user: User, input: SubmissionInput): Promise<{ submissionId: string; itemIds: string[]; duplicate: boolean }> {
  await ensure();
  const prior = await existing(user.id, input.idempotencyKey);
  if (prior) return prior;

  const photoSets = input.photos.length ? input.photos : input.items.map(() => []);
  if (photoSets.flat().some((p) => !ownsUpload(user.id, p))) throw new HttpError(422, "photos");
  if (new Set(photoSets.flat()).size !== photoSets.flat().length) throw new HttpError(422, "photos");
  // Photos already attached mean an earlier request went through, for example before the donor edited and sent again.
  if (photoSets.flat().length) {
    const used = (await sql()`SELECT 1 FROM erx3_photos WHERE pathname = ANY(${photoSets.flat()}) LIMIT 1`) as unknown[];
    if (used.length) throw new HttpError(409, "photos_used");
  }

  const started = Date.now();
  const now = new Date(started).toISOString();
  const submissionId = `SUB-${code(8)}`;
  const items: Item[] = input.items.map((it, index) => {
    // One millisecond apart, so the items keep the order they were entered in.
    const at = new Date(started + index).toISOString();
    const screening = screenItem(it);
    const base = {
      id: makeId(input.emirate, secureRand),
      submissionId,
      userId: user.id,
      emirate: input.emirate,
      area: input.area,
      screening,
      status: "submitted" as const,
      decisionReason: "",
      referredTo: "",
      flagged: screening.autoFlag,
      sample: false,
      createdAt: at,
      updatedAt: at,
    };
    return it.kind === "medicine"
      ? {
          ...base,
          kind: "medicine",
          name: it.name,
          ingredient: it.ingredient,
          strength: it.strength,
          form: it.form,
          category: null,
          quantity: it.quantity,
          unit: "box",
          unitsPerBox: it.unitsPerBox,
          expiry: it.expiry,
          batch: it.batch,
          packaging: it.packaging,
          storageOk: it.storageOk,
          refrigeration: it.refrigeration,
          controlled: it.controlled,
          storageNotes: "",
        }
      : {
          ...base,
          kind: "consumable",
          name: it.name,
          ingredient: "",
          strength: "",
          form: null,
          category: it.category,
          quantity: it.quantity,
          unit: it.unit,
          unitsPerBox: null,
          expiry: it.expiry,
          batch: "",
          packaging: it.packaging,
          storageOk: null,
          refrigeration: null,
          controlled: null,
          storageNotes: it.storageNotes,
        };
  });

  const q = sql();
  try {
    await q.transaction([
      q`INSERT INTO erx3_submissions (id, user_id, idempotency_key, declaration_version, declared_at, sample, created_at)
        VALUES (${submissionId}, ${user.id}, ${input.idempotencyKey}, ${input.declarationVersion}, ${now}, false, ${now})`,
      ...items.map((it) => insertNewItemQuery(it)),
      ...items.flatMap((it, i) => photoSets[i].map((p) => q`INSERT INTO erx3_photos (item_id, pathname) VALUES (${it.id}, ${p})`)),
      ...items.flatMap((it, i) => (input.items[i].gtin ? [q`INSERT INTO erx3_item_gtins (item_id, gtin) VALUES (${it.id}, ${input.items[i].gtin})`] : [])),
      ...items.map(
        (it) => q`INSERT INTO erx3_events (item_id, action, to_value, note, actor_id, actor_role, at)
          VALUES (${it.id}, 'submitted', 'submitted', ${it.screening.result}, ${user.id}, 'user', ${now})`,
      ),
    ]);
  } catch (e) {
    // A concurrent duplicate (same idempotency key) lost the race: return the winner.
    const again = await existing(user.id, input.idempotencyKey);
    if (again) return again;
    if ((e as { code?: string; constraint?: string }).code === "23505" && /photos/.test(String((e as { constraint?: string }).constraint ?? (e as Error).message))) throw new HttpError(409, "photos_used");
    throw e;
  }
  return { submissionId, itemIds: items.map((i) => i.id), duplicate: false };
}
