import { describe, expect, it } from "vitest";
import { labelDestination } from "@/lib/label-route";

describe("labelDestination", () => {
  const ref = "ERX-AUH-7KQ2MP";
  it("sends each person to the view they are allowed to see", () => {
    expect(labelDestination(ref, { signedIn: false, role: null, isOwner: false, partnerHasReferral: false })).toBe(`/signin?next=/r/${ref}`);
    expect(labelDestination(ref, { signedIn: true, role: "admin", isOwner: false, partnerHasReferral: false })).toBe(`/admin?item=${ref}`);
    expect(labelDestination(ref, { signedIn: true, role: "reviewer_demo", isOwner: false, partnerHasReferral: false })).toBe(`/admin?item=${ref}`);
    expect(labelDestination(ref, { signedIn: true, role: "user", isOwner: true, partnerHasReferral: false })).toBe(`/items/${ref}`);
    expect(labelDestination(ref, { signedIn: true, role: "partner", isOwner: false, partnerHasReferral: true })).toBe(`/partner/${ref}`);
  });
  it("gives everyone else a page that says nothing about the item", () => {
    expect(labelDestination(ref, { signedIn: true, role: "user", isOwner: false, partnerHasReferral: false })).toBeNull();
    expect(labelDestination(ref, { signedIn: true, role: "partner", isOwner: false, partnerHasReferral: false })).toBeNull();
  });
});
