import type { Status } from "./domain";

const NEXT: Record<Status, Status[]> = {
  submitted: ["under_assessment", "info_required", "eligible_referral", "not_eligible", "closed"],
  under_assessment: ["info_required", "eligible_referral", "not_eligible", "closed"],
  info_required: ["under_assessment", "not_eligible", "closed"],
  eligible_referral: ["referred", "under_assessment", "not_eligible", "closed"],
  referred: ["closed"],
  not_eligible: ["under_assessment", "closed"],
  closed: [],
};

export const nextStatuses = (from: Status): Status[] => NEXT[from];

export const canTransition = (from: Status, to: Status) => NEXT[from].includes(to);

/** Every decision is recorded with its reason; only opening the assessment needs none. */
export const reasonRequired = (from: Status, to: Status) => !(from === "submitted" && to === "under_assessment");

export const isOpen = (s: Status) => s !== "closed" && s !== "not_eligible" && s !== "referred";
