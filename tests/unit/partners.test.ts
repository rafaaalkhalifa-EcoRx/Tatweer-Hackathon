import { describe, expect, it } from "vitest";
import { canReferralMove, partnerApplicationSchema, partnerServes, roleWithPartner } from "@/lib/partners";

const app = { organisation: "Al Noor Charity", licenceNo: "DOH-12345", authority: "doh", emirates: ["abu_dhabi"], accepts: "both", note: "" };

describe("partnerApplicationSchema", () => {
  it("accepts a complete application", () => {
    expect(partnerApplicationSchema.safeParse(app).success).toBe(true);
  });
  it("needs at least one emirate, a known authority and a licence number", () => {
    expect(partnerApplicationSchema.safeParse({ ...app, emirates: [] }).success).toBe(false);
    expect(partnerApplicationSchema.safeParse({ ...app, authority: "fda" }).success).toBe(false);
    expect(partnerApplicationSchema.safeParse({ ...app, licenceNo: " " }).success).toBe(false);
    expect(partnerApplicationSchema.safeParse({ ...app, emirates: ["mars"] }).success).toBe(false);
  });
  it("removes duplicate emirates", () => {
    const r = partnerApplicationSchema.parse({ ...app, emirates: ["dubai", "dubai"] });
    expect(r.emirates).toEqual(["dubai"]);
  });
});

describe("canReferralMove", () => {
  it("follows pending → accepted → received → outcome", () => {
    expect(canReferralMove("pending", "accepted")).toBe(true);
    expect(canReferralMove("pending", "declined")).toBe(true);
    expect(canReferralMove("accepted", "received")).toBe(true);
    expect(canReferralMove("received", "recovered")).toBe(true);
    expect(canReferralMove("received", "disposed")).toBe(true);
  });
  it("refuses skipping steps and moving finished referrals", () => {
    expect(canReferralMove("pending", "received")).toBe(false);
    expect(canReferralMove("accepted", "disposed")).toBe(false);
    expect(canReferralMove("declined", "accepted")).toBe(false);
    expect(canReferralMove("disposed", "recovered")).toBe(false);
    expect(canReferralMove("received", "withdrawn")).toBe(false);
  });
  it("lets the admin withdraw only before receipt", () => {
    expect(canReferralMove("pending", "withdrawn")).toBe(true);
    expect(canReferralMove("accepted", "withdrawn")).toBe(true);
  });
});

describe("partnerServes", () => {
  const p = { emirates: ["abu_dhabi", "dubai"], accepts: "medicine" as const, status: "approved" as const };
  it("matches emirate and kind for an approved partner", () => {
    expect(partnerServes(p, { emirate: "dubai", kind: "medicine" })).toBe(true);
    expect(partnerServes(p, { emirate: "sharjah", kind: "medicine" })).toBe(false);
    expect(partnerServes(p, { emirate: "dubai", kind: "consumable" })).toBe(false);
    expect(partnerServes({ ...p, accepts: "both" }, { emirate: "dubai", kind: "consumable" })).toBe(true);
    expect(partnerServes({ ...p, status: "suspended" }, { emirate: "dubai", kind: "medicine" })).toBe(false);
  });
});

describe("roleWithPartner", () => {
  it("makes an approved partner contact a partner, but never overrides configured roles", () => {
    expect(roleWithPartner("user", "approved")).toBe("partner");
    expect(roleWithPartner("user", "pending")).toBe("user");
    expect(roleWithPartner("user", "suspended")).toBe("user");
    expect(roleWithPartner("user", null)).toBe("user");
    expect(roleWithPartner("admin", "approved")).toBe("admin");
    expect(roleWithPartner("reviewer_demo", "approved")).toBe("reviewer_demo");
  });
});
