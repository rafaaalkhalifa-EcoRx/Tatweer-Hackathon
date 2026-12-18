import { describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { ensure, sql } from "@/lib/server/db";
import { gtinSuggestion } from "@/lib/server/gtin";
import { createSubmission } from "@/lib/server/submissions";
import { createUser } from "@/lib/server/users";
import { DECLARATION_VERSION, submissionSchema } from "@/lib/submission-schema";

// A GTIN with a valid check digit that nothing else in the shared database uses.
const GTIN = "00012345600012";

describe("pack code suggestions", () => {
  it("suggests the product registered before with the same pack code", async () => {
    await ensure();
    await sql()`DELETE FROM erx3_item_gtins WHERE gtin = ${GTIN}`;
    expect(await gtinSuggestion(GTIN)).toBeNull();
    const u = await createUser({ fullName: "Gtin Test", email: `gtin-${randomUUID()}@example.com`, mobile: "+971500000000", passwordHash: "x", userType: "individual", emirate: "dubai", area: "deira" });
    const med = { kind: "medicine", name: "Metformin", ingredient: "Metformin", strength: "500 mg", form: "tablet", quantity: 1, unitsPerBox: 30, expiry: "2029-01-01", batch: "", packaging: "intact", storageOk: true, refrigeration: false, controlled: "no", gtin: GTIN };
    const { submissionId } = await createSubmission(u, submissionSchema.parse({ items: [med], idempotencyKey: randomUUID(), declarationVersion: DECLARATION_VERSION, accepted: true, emirate: "dubai", area: "deira" }));
    expect(await gtinSuggestion(GTIN)).toEqual({ kind: "medicine", name: "Metformin", strength: "500 mg", form: "tablet", category: null });
    expect(await gtinSuggestion("not-a-code")).toBeNull();
    await sql()`DELETE FROM erx3_submissions WHERE id = ${submissionId}`;
    await sql()`DELETE FROM erx3_users WHERE id = ${u.id}`;
  });
});
