import { MUST_BE_SEALED_ORIGINAL, type ItemInput, type ReasonCode, type Screening, type ScreeningResult } from "./domain";

const RANK: Record<ScreeningResult, number> = { meets_preliminary: 0, specialist_review: 1, does_not_meet: 2 };

/** Calendar date in the UAE (UTC+4, no daylight saving). */
export function uaeToday(now = new Date()): string {
  return new Date(now.getTime() + 4 * 3600_000).toISOString().slice(0, 10);
}

export function addMonths(isoDate: string, months: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, last));
  return target.toISOString().slice(0, 10);
}

const validDate = (s: string | null) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z"));

/**
 * Preliminary screening from the donor's answers. It never accepts an item:
 * every record still goes to review by an authorized entity.
 */
export function screenItem(item: ItemInput, today = uaeToday()): Screening {
  const found: [ReasonCode, ScreeningResult][] = [];
  const expired = item.expiry !== null && (!validDate(item.expiry) || item.expiry <= today);

  if (item.kind === "medicine") {
    if (expired) found.push(["expired", "does_not_meet"]);
    if (item.packaging === "opened_used") found.push(["opened_used", "does_not_meet"]);
    else if (item.packaging === "outer_opened") found.push(["outer_opened", "specialist_review"]);
    if (!expired && item.expiry < addMonths(today, 6)) found.push(["expiry_under_6_months", "specialist_review"]);
    if (item.refrigeration) found.push(["refrigeration", "specialist_review"]);
    if (item.controlled === "yes") found.push(["controlled", "does_not_meet"]);
    else if (item.controlled === "unsure") found.push(["controlled_unsure", "specialist_review"]);
    if (item.storageOk !== true) found.push(["storage_uncertain", "specialist_review"]);
  } else {
    if (expired) found.push(["expired", "does_not_meet"]);
    if (item.packaging === "unsealed")
      found.push([MUST_BE_SEALED_ORIGINAL.includes(item.category) ? "unsealed_original_required" : "unsealed", "does_not_meet"]);
    if (!found.length) return { result: "meets_preliminary", reasons: ["partner_confirmation"], autoFlag: false };
  }

  const result = found.reduce<ScreeningResult>((w, [, r]) => (RANK[r] > RANK[w] ? r : w), "meets_preliminary");
  return {
    result,
    reasons: found.map(([c]) => c),
    autoFlag: item.kind === "medicine" && item.controlled === "yes",
  };
}
