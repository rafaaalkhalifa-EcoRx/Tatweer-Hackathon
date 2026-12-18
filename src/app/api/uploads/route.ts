import { randomBytes } from "node:crypto";
import { del, list, put } from "@vercel/blob";
import { sql } from "@/lib/server/db";
import { assertSameOrigin, json, rateLimit, route } from "@/lib/server/http";
import { HttpError, requireUser } from "@/lib/server/session";
import { checkUpload, MAX_PENDING_UPLOADS, MAX_PHOTO_BYTES, uploadHousekeeping } from "@/lib/photo-rules";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

// Raw image body, one photo per request. The browser resizes before sending.
export const POST = route(async (req: Request) => {
  assertSameOrigin(req);
  const user = await requireUser();
  await rateLimit(`upload:${user.id}`, 100, 3600);
  await rateLimit(`upload-day:${user.id}`, 200, 86400);
  await rateLimit("upload-day:all", 3000, 86400);
  const type = (req.headers.get("content-type") ?? "").split(";")[0].trim();
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_PHOTO_BYTES) throw new HttpError(413, "too_large");
  const body = new Uint8Array(await req.arrayBuffer());
  const problem = checkUpload(type, body.byteLength);
  if (problem) throw new HttpError(problem === "too_large" ? 413 : 415, problem);
  if (!sniff(body, type)) throw new HttpError(415, "unsupported_type");
  await housekeeping(user.id);
  const pathname = `items/${user.id}/${randomBytes(12).toString("hex")}.${EXT[type]}`;
  await put(pathname, Buffer.from(body), { access: "private", contentType: type, addRandomSuffix: false });
  return json({ pathname }, 201);
});

/** Deletes this user's photos that were never attached within a day, and refuses more once a full submission's worth is pending. */
async function housekeeping(userId: string) {
  const prefix = `items/${userId}/`;
  const { blobs } = await list({ prefix, limit: 1000 });
  if (!blobs.length) return;
  const rows = (await sql()`SELECT pathname FROM erx3_photos WHERE pathname LIKE ${prefix + "%"}`) as { pathname: string }[];
  const { stale, pending } = uploadHousekeeping(blobs, new Set(rows.map((r) => r.pathname)), new Date());
  if (stale.length) await del(stale).catch(() => {});
  if (pending >= MAX_PENDING_UPLOADS) throw new HttpError(429, "too_many_pending");
}

/** Checks the file signature so a renamed file cannot pass as an image. */
function sniff(b: Uint8Array, type: string) {
  if (type === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (type === "image/png") return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  if (type === "image/webp") return String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP";
  return false;
}
