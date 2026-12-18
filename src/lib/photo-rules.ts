import type { Role } from "./domain";

export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
export const MAX_PHOTOS_PER_ITEM = 4;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export function checkUpload(type: string, size: number): "unsupported_type" | "empty" | "too_large" | null {
  if (!TYPES.includes(type)) return "unsupported_type";
  if (size <= 0) return "empty";
  if (size > MAX_PHOTO_BYTES) return "too_large";
  return null;
}

/** Uploads live under items/<userId>/; anything else (or a path trick) is not the user's. */
export function ownsUpload(userId: string, pathname: string): boolean {
  return pathname.startsWith(`items/${userId}/`) && !pathname.includes("..") && /^items\/[\w-]+\/[\w.-]+$/.test(pathname);
}

export function canViewPhoto(viewer: { id: string; role: Role }, item: { itemOwner: string | null; sample: boolean }): boolean {
  if (viewer.role === "admin") return true;
  if (viewer.role === "reviewer_demo") return item.sample;
  return item.itemOwner !== null && item.itemOwner === viewer.id;
}

/** Enough unattached photos for one full submission (20 items, 4 photos each), and no more. */
export const MAX_PENDING_UPLOADS = 80;
const STALE_MS = 24 * 3600 * 1000;

/** Splits a user's unattached uploads into ones old enough to delete and a count of recent ones. */
export function uploadHousekeeping(blobs: { pathname: string; uploadedAt: Date }[], attached: Set<string>, now: Date) {
  const stale: string[] = [];
  let pending = 0;
  for (const b of blobs) {
    if (attached.has(b.pathname)) continue;
    if (now.getTime() - b.uploadedAt.getTime() > STALE_MS) stale.push(b.pathname);
    else pending++;
  }
  return { stale, pending };
}
