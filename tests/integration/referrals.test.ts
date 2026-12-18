import { describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { DEMO_PARTNER_ID, ensure, sql } from "@/lib/server/db";
import { changeStatus, getItemDetail, getItemFor, recordOutcome } from "@/lib/server/items";
import { forViewer } from "@/lib/server/redact";
import { listNotifications } from "@/lib/server/notifications";
import { applyAsPartner, decidePartner, listPartners, partnerForUser } from "@/lib/server/partners";
import { getReferralFor, listReferralsFor, partnerAct, partnerStatsFor, withdrawReferral } from "@/lib/server/referrals";
import { createSubmission } from "@/lib/server/submissions";
import { createUser, getUser } from "@/lib/server/users";
import { DECLARATION_VERSION, submissionSchema } from "@/lib/submission-schema";

const admin = { id: "admin-test", role: "admin" as const };

async function newUser(tag: string, emirate = "sharjah" as const, area = "sharjah_city" as const) {
  return createUser({ fullName: "Ref Test", email: `${tag}-${randomUUID()}@example.com`, mobile: "+971500000000", passwordHash: "x", userType: "charity_partner", emirate, area });
}

async function eligibleItem(kind: "medicine" | "consumable" = "consumable") {
  const donor = await newUser("donor");
  const item =
    kind === "consumable"
      ? { kind, category: "wound_care", name: "Gauze", quantity: 2, unit: "pack", expiry: "2029-01-01", packaging: "sealed", storageNotes: "" }
      : { kind, name: "Paracetamol", strength: "500 mg", form: "tablet", boxes: 1, unitsPerBox: 20, expiry: "2029-01-01", packaging: "intact", storageConfirmed: "yes", refrigeration: "no", controlled: "no", storageNotes: "" };
  const input = submissionSchema.parse({ items: [item], idempotencyKey: randomUUID(), declarationVersion: DECLARATION_VERSION, accepted: true, emirate: "sharjah", area: "sharjah_city" });
  const { itemIds, submissionId } = await createSubmission(donor, input);
  await changeStatus(admin, itemIds[0], "under_assessment", { reason: "" });
  await changeStatus(admin, itemIds[0], "eligible_referral", { reason: "Sealed and in date" });
  return { donor, id: itemIds[0], submissionId };
}

async function approvedPartner(accepts: "medicine" | "consumable" | "both" = "both", emirates: ("sharjah" | "dubai" | "fujairah")[] = ["sharjah", "dubai"]) {
  const contact = await newUser("partner");
  const p = await applyAsPartner(contact, { organisation: `Partner ${randomUUID().slice(0, 6)}`, licenceNo: "LIC-1", authority: "mohap", emirates, accepts, note: "" });
  await decidePartner(admin, p.id, "approved", "Licence checked");
  return { contact: (await getUser(contact.id))!, partnerId: p.id };
}

async function cleanup(ids: { users: string[]; submissions: string[]; partners: string[] }) {
  await sql()`DELETE FROM erx3_submissions WHERE id = ANY(${ids.submissions})`;
  await sql()`DELETE FROM erx3_partners WHERE id = ANY(${ids.partners})`;
  await sql()`DELETE FROM erx3_users WHERE id = ANY(${ids.users})`;
}

describe("partner applications", () => {
  it("are pending until approved, and approval makes the contact a partner", async () => {
    await ensure();
    const u = await newUser("applicant");
    const p = await applyAsPartner(u, { organisation: "Al Noor", licenceNo: "DOH-1", authority: "doh", emirates: ["abu_dhabi"], accepts: "both", note: "" });
    expect(p.status).toBe("pending");
    expect((await getUser(u.id))?.role).toBe("user");
    await expect(applyAsPartner(u, { organisation: "Again", licenceNo: "X", authority: "doh", emirates: ["dubai"], accepts: "both", note: "" })).rejects.toMatchObject({ status: 409 });
    await expect(decidePartner(admin, p.id, "rejected", "no")).rejects.toMatchObject({ code: "reason_required" });
    await decidePartner(admin, p.id, "approved", "Licence checked");
    expect((await getUser(u.id))?.role).toBe("partner");
    expect((await partnerForUser(u.id))?.status).toBe("approved");
    expect((await listNotifications(u.id)).items[0]).toMatchObject({ kind: "partner_decision" });
    await decidePartner(admin, p.id, "suspended", "Licence expired");
    expect((await getUser(u.id))?.role).toBe("user");
    expect((await listPartners()).some((x) => x.id === DEMO_PARTNER_ID)).toBe(true);
    await cleanup({ users: [u.id], submissions: [], partners: [p.id] });
  });
});

describe("referral workflow", () => {
  it("refers to a matching partner, hides the donor, and follows accept → received → outcome", async () => {
    await ensure();
    const { donor, id, submissionId } = await eligibleItem();
    const a = await approvedPartner();
    const b = await approvedPartner();
    const far = await approvedPartner("both", ["fujairah"]);
    const medsOnly = await approvedPartner("medicine");

    await expect(changeStatus(admin, id, "referred", { reason: "Partner ready" })).rejects.toMatchObject({ code: "partner_required" });
    await expect(changeStatus(admin, id, "referred", { reason: "Partner ready", partnerId: far.partnerId })).rejects.toMatchObject({ code: "partner_mismatch" });
    await expect(changeStatus(admin, id, "referred", { reason: "Partner ready", partnerId: medsOnly.partnerId })).rejects.toMatchObject({ code: "partner_mismatch" });
    await changeStatus(admin, id, "referred", { reason: "Partner ready", partnerId: a.partnerId });

    // Partner B and the donor-free view.
    expect(await getReferralFor(b.contact, id)).toBeNull();
    const view = await getReferralFor(a.contact, id);
    expect(view?.referral.status).toBe("pending");
    expect(JSON.stringify(view)).not.toContain(donor.email);
    expect(JSON.stringify(view)).not.toContain(donor.fullName);
    expect(JSON.stringify(view)).not.toContain(donor.mobile);
    expect((await listReferralsFor(a.contact)).map((r) => r.itemId)).toContain(id);
    expect((await listNotifications(a.contact.id)).items[0]).toMatchObject({ kind: "referral_new", itemId: id });

    await expect(partnerAct(b.contact, id, "accepted", "")).rejects.toMatchObject({ status: 404 });
    await expect(partnerAct(a.contact, id, "received", "")).rejects.toMatchObject({ code: "invalid_transition" });
    await partnerAct(a.contact, id, "accepted", "");
    await expect(partnerAct(a.contact, id, "accepted", "")).rejects.toMatchObject({ code: "invalid_transition" });
    await partnerAct(a.contact, id, "received", "Collected on site");
    await expect(partnerAct(a.contact, id, "recovered", "")).rejects.toMatchObject({ code: "note_required" });
    await partnerAct(a.contact, id, "disposed", "Sent to licensed incineration");

    const stats = await partnerStatsFor(a.contact);
    expect(stats).toMatchObject({ acceptanceRate: 1, counts: { total: 1, disposed: 1 } });
    expect(stats?.medianDaysToAnswer).not.toBeNull();
    expect(await partnerStatsFor(donor)).toBeNull();

    const d = await getItemFor(donor, id);
    expect(d?.item.status).toBe("closed");
    expect(d?.outcome).toMatchObject({ outcome: "disposed" });
    expect((await listNotifications(donor.id)).items.slice(0, 3).map((n) => n.kind)).toEqual(["status_changed", "partner_update", "partner_update"]);

    // The partner's notes are for EcoRx, not the donor.
    expect(JSON.stringify(d)).not.toContain("licensed incineration");
    expect(JSON.stringify(d)).not.toContain("Collected on site");

    await cleanup({ users: [donor.id, a.contact.id, b.contact.id, far.contact.id, medsOnly.contact.id], submissions: [submissionId], partners: [a.partnerId, b.partnerId, far.partnerId, medsOnly.partnerId] });
  });

  it("returns a declined item for a new referral, allows one active referral, and lets the admin withdraw", async () => {
    await ensure();
    const { donor, id, submissionId } = await eligibleItem();
    const a = await approvedPartner();
    const b = await approvedPartner();
    await changeStatus(admin, id, "referred", { reason: "Partner ready", partnerId: a.partnerId });
    await expect(partnerAct(a.contact, id, "declined", "no")).rejects.toMatchObject({ code: "reason_required" });
    await partnerAct(a.contact, id, "declined", "No storage capacity this month");
    const donorView = await getItemFor(donor, id);
    expect(donorView?.item.status).toBe("eligible_referral");
    // The partner's reasons are for EcoRx, not the donor.
    expect(JSON.stringify(donorView)).not.toContain("No storage capacity");
    expect(await getReferralFor(a.contact, id)).not.toBeNull(); // history stays visible to the partner

    await changeStatus(admin, id, "referred", { reason: "Second partner", partnerId: b.partnerId });
    await withdrawReferral(admin, id, "Item no longer available");
    expect((await getItemFor(donor, id))?.item.status).toBe("eligible_referral");
    await expect(partnerAct(b.contact, id, "accepted", "")).rejects.toMatchObject({ code: "invalid_transition" });

    // A suspended partner loses access to actions.
    await changeStatus(admin, id, "referred", { reason: "Third try", partnerId: b.partnerId });
    await decidePartner(admin, b.partnerId, "suspended", "Licence expired");
    await expect(partnerAct((await getUser(b.contact.id))!, id, "accepted", "")).rejects.toMatchObject({ status: 403 });

    await cleanup({ users: [donor.id, a.contact.id, b.contact.id], submissions: [submissionId], partners: [a.partnerId, b.partnerId] });
  });
});

describe("ending referrals from the EcoRx side", () => {
  it("notifies the partner when a referred item is closed, and hides reasons from the demo reviewer", async () => {
    await ensure();
    const { id, submissionId, donor } = await eligibleItem();
    const a = await approvedPartner();
    await changeStatus(admin, id, "referred", { reason: "Partner ready", partnerId: a.partnerId });
    await partnerAct(a.contact, id, "accepted", "");
    await changeStatus(admin, id, "closed", { reason: "Donor withdrew the item" });
    expect((await listNotifications(a.contact.id)).items[0]).toMatchObject({ kind: "referral_withdrawn", itemId: id });
    const d = (await getItemDetail(id))!;
    expect(forViewer(d, "reviewer_demo").referrals.every((r) => r.reason === null || r.reason === "•••")).toBe(true);
    await cleanup({ users: [donor.id, a.contact.id], submissions: [submissionId], partners: [a.partnerId] });
  });

  it("closes the item when the admin records the outcome on the partner's behalf", async () => {
    await ensure();
    const { id, submissionId, donor } = await eligibleItem();
    const a = await approvedPartner();
    await changeStatus(admin, id, "referred", { reason: "Partner ready", partnerId: a.partnerId });
    await recordOutcome(admin, id, "received", "Receipt by phone");
    await recordOutcome(admin, id, "recovered", "Confirmed by partner email");
    const d = (await getItemFor(donor, id))!;
    expect(d.item.status).toBe("closed");
    expect((await listNotifications(donor.id)).items[0]).toMatchObject({ kind: "status_changed", to: "closed" });
    await cleanup({ users: [donor.id, a.contact.id], submissions: [submissionId], partners: [a.partnerId] });
  });

  it("returns a suspended partner's open referrals to eligible", async () => {
    await ensure();
    const { id, submissionId, donor } = await eligibleItem();
    const a = await approvedPartner();
    await changeStatus(admin, id, "referred", { reason: "Partner ready", partnerId: a.partnerId });
    await decidePartner(admin, a.partnerId, "suspended", "Licence under review");
    const d = (await getItemFor(donor, id))!;
    expect(d.item.status).toBe("eligible_referral");
    expect(d.item.decisionReason).toBe("");
    expect((await getItemDetail(id))!.referrals[0].status).toBe("withdrawn");
    await cleanup({ users: [donor.id, a.contact.id], submissions: [submissionId], partners: [a.partnerId] });
  });
});
