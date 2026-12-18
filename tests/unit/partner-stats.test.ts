import { describe, expect, it } from "vitest";
import { partnerStats, type PartnerStatRow } from "@/lib/partner-stats";

const r = (p: Partial<PartnerStatRow>): PartnerStatRow => ({ status: "pending", kind: "medicine", category: "analgesic", createdAt: "2026-12-01T00:00:00Z", respondedAt: null, ...p });

describe("partnerStats", () => {
  const rows = [
    r({}),
    r({ status: "accepted", respondedAt: "2026-12-02T00:00:00Z" }),
    r({ status: "received", respondedAt: "2026-12-03T00:00:00Z" }),
    r({ status: "recovered", respondedAt: "2026-12-01T12:00:00Z", kind: "consumable", category: "wound_care" }),
    r({ status: "disposed", respondedAt: "2026-12-05T00:00:00Z" }),
    r({ status: "declined", respondedAt: "2026-12-01T06:00:00Z" }),
    r({ status: "withdrawn" }),
  ];
  const s = partnerStats(rows);
  it("counts referrals by stage", () => {
    expect(s.counts).toEqual({ total: 7, awaiting: 1, inProgress: 2, recovered: 1, disposed: 1, declined: 1, withdrawn: 1 });
  });
  it("acceptance rate counts every referral the partner answered", () => {
    // accepted, received, recovered, disposed = 4 accepted of 5 answered
    expect(s.acceptanceRate).toBeCloseTo(0.8);
  });
  it("reports the median days to answer", () => {
    // 0.25, 0.5, 1, 2, 4 days → median 1
    expect(s.medianDaysToAnswer).toBe(1);
  });
  it("breaks referrals down by item kind and category", () => {
    expect(s.byKind).toEqual({ medicine: 6, consumable: 1 });
    expect(s.byCategory[0]).toEqual({ category: "analgesic", count: 6 });
  });
  it("handles a partner with no referrals", () => {
    expect(partnerStats([])).toMatchObject({ acceptanceRate: null, medianDaysToAnswer: null, counts: { total: 0 } });
  });
});
