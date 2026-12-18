import { describe, expect, it } from "vitest";
import { canTransition, nextStatuses, reasonRequired } from "@/lib/status";

describe("status transitions", () => {
  it("follows the review workflow", () => {
    expect(canTransition("submitted", "under_assessment")).toBe(true);
    expect(canTransition("under_assessment", "info_required")).toBe(true);
    expect(canTransition("under_assessment", "eligible_referral")).toBe(true);
    expect(canTransition("under_assessment", "not_eligible")).toBe(true);
    expect(canTransition("info_required", "under_assessment")).toBe(true);
    expect(canTransition("eligible_referral", "referred")).toBe(true);
    expect(canTransition("referred", "closed")).toBe(true);
    expect(canTransition("not_eligible", "closed")).toBe(true);
  });
  it("lets an admin close from any open state, and nothing leaves closed", () => {
    for (const s of ["submitted", "under_assessment", "info_required", "eligible_referral", "referred", "not_eligible"] as const) expect(canTransition(s, "closed")).toBe(true);
    expect(nextStatuses("closed")).toEqual([]);
  });
  it("forbids skipping straight to referral or moving backwards from referral", () => {
    expect(canTransition("submitted", "referred")).toBe(false);
    expect(canTransition("under_assessment", "referred")).toBe(false);
    expect(canTransition("referred", "eligible_referral")).toBe(false);
    expect(canTransition("referred", "submitted")).toBe(false);
    expect(canTransition("under_assessment", "under_assessment")).toBe(false);
  });
  it("requires a reason for every decision except starting the assessment", () => {
    expect(reasonRequired("submitted", "under_assessment")).toBe(false);
    expect(reasonRequired("under_assessment", "not_eligible")).toBe(true);
    expect(reasonRequired("under_assessment", "info_required")).toBe(true);
    expect(reasonRequired("eligible_referral", "referred")).toBe(true);
  });
});
