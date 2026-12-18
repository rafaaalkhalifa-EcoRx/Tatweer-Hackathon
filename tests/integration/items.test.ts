import { describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { DEMO_PARTNER_ID, sql } from "@/lib/server/db";
import { applyAsPartner, decidePartner } from "@/lib/server/partners";
import { changeStatus, getItemFor, recordOutcome, replyToRequest } from "@/lib/server/items";
import { listNotifications } from "@/lib/server/notifications";
import { createSubmission } from "@/lib/server/submissions";
import { createUser } from "@/lib/server/users";
import { DECLARATION_VERSION, submissionSchema } from "@/lib/submission-schema";

async function userWithItem() {
  const user = await createUser({ fullName: "Flow Test", email: `flow-${randomUUID()}@example.com`, mobile: "+971500000000", passwordHash: "x", userType: "individual", emirate: "sharjah", area: "sharjah_city" });
  const input = submissionSchema.parse({
    items: [{ kind: "consumable", category: "wound_care", name: "Gauze", quantity: 2, unit: "pack", expiry: "2029-01-01", packaging: "sealed", storageNotes: "" }],
    idempotencyKey: randomUUID(), declarationVersion: DECLARATION_VERSION, accepted: true, emirate: "sharjah", area: "sharjah_city",
  });
  const { itemIds, submissionId } = await createSubmission(user, input);
  return { user, id: itemIds[0], submissionId };
}

describe("item workflow", () => {
  it("enforces access, transitions, reasons, notifications and outcomes", async () => {
    const { user, id, submissionId } = await userWithItem();
    const admin = { id: "admin-test", role: "admin" as const };
    const stranger = { id: randomUUID(), role: "user" as const };

    expect(await getItemFor(stranger, id)).toBeNull();
    expect((await getItemFor(user, id))?.item.id).toBe(id);
    await expect(changeStatus({ id: "r", role: "reviewer_demo" }, id, "under_assessment", { reason: "" })).rejects.toMatchObject({ status: 403 });

    await changeStatus(admin, id, "under_assessment", { reason: "" });
    await expect(changeStatus(admin, id, "not_eligible", { reason: "no" })).rejects.toMatchObject({ code: "reason_required" });
    await expect(changeStatus(admin, id, "referred", { reason: "Going to partner" })).rejects.toMatchObject({ code: "invalid_transition" });

    await changeStatus(admin, id, "info_required", { reason: "Please add a photo of the label" });
    let n = await listNotifications(user.id);
    expect(n.unread).toBe(2);
    expect(n.items[0]).toMatchObject({ kind: "info_requested", to: "info_required", note: "Please add a photo of the label" });

    await expect(replyToRequest(stranger, id, "hi")).rejects.toMatchObject({ status: 404 });
    await replyToRequest(user, id, "Label shows batch 22A");
    await changeStatus(admin, id, "eligible_referral", { reason: "Sealed and in date" });
    await expect(changeStatus(admin, id, "referred", { reason: "Partner ready" })).rejects.toMatchObject({ code: "partner_required" });
    await expect(recordOutcome(admin, id, "received", "")).rejects.toMatchObject({ code: "not_referred" });
    const contact = await createUser({ fullName: "Partner Contact", email: `pc-${randomUUID()}@example.com`, mobile: "+971500000000", passwordHash: "x", userType: "charity_partner", emirate: "sharjah", area: "sharjah_city" });
    const partner = await applyAsPartner(contact, { organisation: "Partner A", licenceNo: "L-1", authority: "mohap", emirates: ["sharjah"], accepts: "both", note: "" });
    await decidePartner(admin, partner.id, "approved", "Licence checked");
    await expect(changeStatus(admin, id, "referred", { reason: "Partner ready", partnerId: DEMO_PARTNER_ID })).rejects.toMatchObject({ code: "partner_mismatch" });
    await changeStatus(admin, id, "referred", { reason: "Partner ready", partnerId: partner.id });
    await expect(recordOutcome(admin, id, "recovered", "")).rejects.toMatchObject({ code: "not_received" });
    await recordOutcome(admin, id, "received", "Signed receipt");
    const d = await recordOutcome(admin, id, "recovered", "Confirmed by partner");
    expect(d?.outcome).toMatchObject({ outcome: "recovered" });
    expect(d?.events.map((e) => e.action)).toEqual(["submitted", "status_changed", "info_requested", "user_replied", "status_changed", "status_changed", "outcome_received", "outcome_recovered", "status_changed"]);
    expect(d?.item.status).toBe("closed");
    n = await listNotifications(user.id);
    expect(n.items.map((x) => x.to)).toEqual(["closed", "referred", "eligible_referral", "info_required", "under_assessment"]);

    await sql()`DELETE FROM erx3_submissions WHERE id = ${submissionId}`;
    expect(d?.referrals[0]).toMatchObject({ partnerId: partner.id, status: "recovered" });
    await sql()`DELETE FROM erx3_partners WHERE id = ${partner.id}`;
    await sql()`DELETE FROM erx3_users WHERE id = ANY(${[user.id, contact.id]})`;
  });
});
