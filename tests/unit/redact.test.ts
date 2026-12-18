import { describe, expect, it } from "vitest";
import { forViewer } from "@/lib/server/redact";
import type { ItemDetail } from "@/lib/server/items";

const detail = (sample: boolean) =>
  ({
    item: { id: "ERX-AUH-AAAAAA", sample, storageNotes: "kept by Ahmed 0501234567", decisionReason: "spoke to Ahmed" },
    events: [{ id: 1, action: "reply", from: null, to: null, note: "call me on 050 123 4567", actorRole: "user", at: "" }],
    photos: ["items/u/1.jpg"],
    outcome: { receivedAt: null, outcome: null, outcomeAt: null, evidenceNote: "handed to Ahmed" },
    referrals: [{ id: 1, itemId: "ERX-AUH-AAAAAA", partnerId: "PTN-X", organisation: "Pharmacy", status: "declined", reason: "Ahmed asked us to wait", createdAt: "", updatedAt: "" }],
  }) as unknown as ItemDetail;

describe("forViewer", () => {
  it("hides free text and photos of real items from the demo reviewer", () => {
    const d = forViewer(detail(false), "reviewer_demo");
    expect(d.photos).toEqual([]);
    expect(d.events[0].note).not.toContain("050");
    expect(d.item.storageNotes).not.toContain("Ahmed");
    expect(d.item.decisionReason).not.toContain("Ahmed");
    expect(d.outcome?.evidenceNote).not.toContain("Ahmed");
    expect(d.referrals[0].reason).not.toContain("Ahmed");
  });
  it("leaves demonstration items and admins untouched", () => {
    expect(forViewer(detail(true), "reviewer_demo")).toEqual(detail(true));
    expect(forViewer(detail(false), "admin")).toEqual(detail(false));
  });
});
