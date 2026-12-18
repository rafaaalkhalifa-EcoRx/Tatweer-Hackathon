import type { Role } from "./domain";

/**
 * Where a scanned item label takes someone. The label only carries the reference, so the
 * same QR works for the donor, EcoRx reviewers and the partner it was referred to.
 * Returns null when the person may not see the item.
 */
export function labelDestination(ref: string, who: { signedIn: boolean; role: Role | null; isOwner: boolean; partnerHasReferral: boolean }): string | null {
  if (!who.signedIn) return `/signin?next=/r/${ref}`;
  if (who.role === "admin" || who.role === "reviewer_demo") return `/admin?item=${ref}`;
  if (who.isOwner) return `/items/${ref}`;
  if (who.partnerHasReferral) return `/partner/${ref}`;
  return null;
}
