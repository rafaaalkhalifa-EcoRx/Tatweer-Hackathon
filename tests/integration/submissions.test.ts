import { describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { ensure, sql } from "@/lib/server/db";
import { createSubmission } from "@/lib/server/submissions";
import { createUser } from "@/lib/server/users";
import { DECLARATION_VERSION, submissionSchema } from "@/lib/submission-schema";

describe("createSubmission", () => {
  it("stores every item with server-side screening and is idempotent", async () => {
    await ensure();
    const user = await createUser({ fullName: "Int Test", email: `int-${randomUUID()}@example.com`, mobile: "+971500000000", passwordHash: "x", userType: "individual", emirate: "dubai", area: "deira" });
    const input = submissionSchema.parse({
      items: [
        { kind: "medicine", name: "Insulin glargine", form: "injection_pen", quantity: 1, unitsPerBox: null, expiry: "2028-01-01", batch: "", packaging: "intact", storageOk: true, refrigeration: true, controlled: "no" },
        { kind: "consumable", category: "syringes", name: "Insulin syringes", quantity: 2, unit: "box", expiry: "2028-01-01", packaging: "unsealed", storageNotes: "" },
      ],
      idempotencyKey: randomUUID(),
      declarationVersion: DECLARATION_VERSION,
      accepted: true,
      emirate: "dubai",
      area: "deira",
    });
    const [a, b] = await Promise.all([createSubmission(user, input), createSubmission(user, input)]);
    expect(a.submissionId).toBe(b.submissionId);
    const rows = (await sql()`SELECT id, status, screening, flagged FROM erx3_items WHERE submission_id = ${a.submissionId} ORDER BY created_at, id`) as { id: string; status: string; screening: { result: string; reasons: string[] } }[];
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.status === "submitted" && /^ERX-DXB-[A-Z2-9]{6}$/.test(r.id))).toBe(true);
    const results = rows.map((r) => r.screening.result).sort();
    expect(results).toEqual(["does_not_meet", "specialist_review"]);
    const events = (await sql()`SELECT count(*)::int AS n FROM erx3_events WHERE item_id = ANY(${rows.map((r) => r.id)})`) as { n: number }[];
    expect(events[0].n).toBe(2);
    // A retry returns the references in the order the items were entered, so each name keeps its own reference.
    const retry = await createSubmission(user, input);
    expect(retry.duplicate).toBe(true);
    const first = a.duplicate ? b : a;
    expect(retry.itemIds).toEqual(first.itemIds);
    const names = (await sql()`SELECT id, name FROM erx3_items WHERE id = ANY(${retry.itemIds})`) as { id: string; name: string }[];
    expect(retry.itemIds.map((id) => names.find((n) => n.id === id)?.name)).toEqual(["Insulin glargine", "Insulin syringes"]);
    await sql()`DELETE FROM erx3_users WHERE id = ${user.id}`;
    await sql()`DELETE FROM erx3_submissions WHERE id = ${a.submissionId}`;
  });
});

describe("createSubmission with photos already sent", () => {
  it("answers 409 photos_used instead of a server error", async () => {
    await ensure();
    const user = await createUser({ fullName: "Int Photo", email: `int-${randomUUID()}@example.com`, mobile: "+971500000000", passwordHash: "x", userType: "individual", emirate: "dubai", area: "deira" });
    const photo = `items/${user.id}/${randomUUID().replace(/-/g, "").slice(0, 24)}.jpg`;
    const make = () =>
      submissionSchema.parse({
        items: [{ kind: "consumable", category: "syringes", name: "Insulin syringes", quantity: 2, unit: "box", expiry: "2028-01-01", packaging: "sealed", storageNotes: "" }],
        photos: [[photo]],
        idempotencyKey: randomUUID(),
        declarationVersion: DECLARATION_VERSION,
        accepted: true,
        emirate: "dubai",
        area: "deira",
      });
    const first = await createSubmission(user, make());
    await expect(createSubmission(user, make())).rejects.toMatchObject({ status: 409, message: "photos_used" });
    await sql()`DELETE FROM erx3_submissions WHERE id = ${first.submissionId}`;
    await sql()`DELETE FROM erx3_users WHERE id = ${user.id}`;
  });
});
