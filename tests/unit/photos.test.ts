import { describe, expect, it } from "vitest";
import { canViewPhoto, checkUpload, ownsUpload } from "@/lib/photo-rules";

describe("checkUpload", () => {
  it("accepts JPEG, PNG and WebP up to 4 MB", () => {
    expect(checkUpload("image/jpeg", 4 * 1024 * 1024)).toBeNull();
    expect(checkUpload("image/webp", 1000)).toBeNull();
  });
  it("rejects other types, empty and oversized files", () => {
    expect(checkUpload("text/plain", 10)).toBe("unsupported_type");
    expect(checkUpload("image/svg+xml", 10)).toBe("unsupported_type");
    expect(checkUpload("image/jpeg", 0)).toBe("empty");
    expect(checkUpload("image/jpeg", 4 * 1024 * 1024 + 1)).toBe("too_large");
  });
});

describe("ownership and viewing", () => {
  it("an upload belongs to the user whose folder it is in", () => {
    expect(ownsUpload("u1", "items/u1/abc.jpg")).toBe(true);
    expect(ownsUpload("u1", "items/u12/abc.jpg")).toBe(false);
    expect(ownsUpload("u1", "items/u1/../u2/abc.jpg")).toBe(false);
  });
  it("owners and admins can view; the demo reviewer only demo items; others never", () => {
    const real = { itemOwner: "u1", sample: false };
    expect(canViewPhoto({ id: "u1", role: "user" }, real)).toBe(true);
    expect(canViewPhoto({ id: "u2", role: "user" }, real)).toBe(false);
    expect(canViewPhoto({ id: "a", role: "admin" }, real)).toBe(true);
    expect(canViewPhoto({ id: "r", role: "reviewer_demo" }, real)).toBe(false);
    expect(canViewPhoto({ id: "r", role: "reviewer_demo" }, { itemOwner: null, sample: true })).toBe(true);
  });
});

import { uploadHousekeeping, MAX_PENDING_UPLOADS } from "@/lib/photo-rules";
describe("uploadHousekeeping", () => {
  const now = new Date("2026-12-18T12:00:00Z");
  const old = new Date("2026-12-17T10:00:00Z");
  const fresh = new Date("2026-12-18T11:00:00Z");
  it("marks unattached uploads older than a day for deletion and counts the recent ones", () => {
    const blobs = [
      { pathname: "items/u/a.jpg", uploadedAt: old },
      { pathname: "items/u/b.jpg", uploadedAt: old },
      { pathname: "items/u/c.jpg", uploadedAt: fresh },
    ];
    const r = uploadHousekeeping(blobs, new Set(["items/u/b.jpg"]), now);
    expect(r.stale).toEqual(["items/u/a.jpg"]);
    expect(r.pending).toBe(1);
  });
  it("allows exactly one full submission of pending photos", () => {
    expect(MAX_PENDING_UPLOADS).toBe(80); // one full submission: 20 items × 4 photos
  });
});
