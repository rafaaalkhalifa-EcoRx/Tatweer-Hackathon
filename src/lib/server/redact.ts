import "server-only";
import type { Role } from "../domain";
import type { ItemDetail } from "./items";

const HIDDEN = "•••";
const hide = (v: string | null) => (v ? HIDDEN : v);

/** The demo reviewer sees real items without anything a person typed and without photos. */
export function forViewer(d: ItemDetail, role: Role): ItemDetail {
  if (role !== "reviewer_demo" || d.item.sample) return d;
  return {
    ...d,
    item: { ...d.item, storageNotes: hide(d.item.storageNotes) ?? "", decisionReason: hide(d.item.decisionReason) ?? "" },
    events: d.events.map((e) => ({ ...e, note: hide(e.note) })),
    photos: [],
    referrals: d.referrals.map((r) => ({ ...r, reason: hide(r.reason) })),
    outcome: d.outcome ? { ...d.outcome, evidenceNote: hide(d.outcome.evidenceNote) ?? "" } : null,
  };
}
