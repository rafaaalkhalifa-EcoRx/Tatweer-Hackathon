import type { ItemKind } from "./domain";
import type { ReferralStatus } from "./partners";

export interface PartnerStatRow {
  status: ReferralStatus;
  kind: ItemKind;
  category: string;
  createdAt: string;
  respondedAt: string | null;
}

const ACCEPTED: ReferralStatus[] = ["accepted", "received", "recovered", "disposed"];

export function partnerStats(rows: PartnerStatRow[]) {
  const n = (s: ReferralStatus[]) => rows.filter((r) => s.includes(r.status)).length;
  const answered = rows.filter((r) => ACCEPTED.includes(r.status) || r.status === "declined");
  const days = answered
    .filter((r) => r.respondedAt)
    .map((r) => (Date.parse(r.respondedAt!) - Date.parse(r.createdAt)) / 86_400_000)
    .sort((a, b) => a - b);
  const mid = days.length >> 1;
  const median = days.length ? (days.length % 2 ? days[mid] : (days[mid - 1] + days[mid]) / 2) : null;
  const byCategory = new Map<string, number>();
  for (const r of rows) byCategory.set(r.category, (byCategory.get(r.category) ?? 0) + 1);
  return {
    counts: {
      total: rows.length,
      awaiting: n(["pending"]),
      inProgress: n(["accepted", "received"]),
      recovered: n(["recovered"]),
      disposed: n(["disposed"]),
      declined: n(["declined"]),
      withdrawn: n(["withdrawn"]),
    },
    acceptanceRate: answered.length ? n(ACCEPTED) / answered.length : null,
    medianDaysToAnswer: median === null ? null : Math.round(median * 10) / 10,
    byKind: { medicine: rows.filter((r) => r.kind === "medicine").length, consumable: rows.filter((r) => r.kind === "consumable").length },
    byCategory: [...byCategory].map(([category, count]) => ({ category, count })).sort((a, b) => b.count - a.count),
  };
}
export type PartnerStats = ReturnType<typeof partnerStats>;
