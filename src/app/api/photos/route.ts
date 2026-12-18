import { get } from "@vercel/blob";
import { ensure, sql } from "@/lib/server/db";
import { json, route } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";
import { canViewPhoto, ownsUpload } from "@/lib/photo-rules";

/* eslint-disable @typescript-eslint/no-explicit-any */
export const GET = route(async (req: Request) => {
  const user = await requireUser();
  const pathname = new URL(req.url).searchParams.get("p") ?? "";
  if (!/^items\/[\w-]+\/[\w.-]+$/.test(pathname)) return json({ error: "not_found" }, 404);
  await ensure();
  const rows = (await sql()`SELECT i.user_id, i.sample, EXISTS (
      SELECT 1 FROM erx3_referrals r JOIN erx3_partners pt ON pt.id = r.partner_id
      WHERE r.item_id = i.id AND pt.contact_user_id = ${user.id} AND pt.status = 'approved'
    ) AS referred_to_viewer
    FROM erx3_photos p JOIN erx3_items i ON i.id = p.item_id WHERE p.pathname = ${pathname}`) as any[];
  const allowed = rows.length
    ? canViewPhoto(user, { itemOwner: rows[0].user_id, sample: rows[0].sample }) || rows[0].referred_to_viewer === true
    : ownsUpload(user.id, pathname);
  if (!allowed) return json({ error: "not_found" }, 404);
  const blob = await get(pathname, { access: "private" });
  if (!blob || blob.statusCode !== 200) return json({ error: "not_found" }, 404);
  return new Response(blob.stream, {
    headers: {
      "content-type": blob.headers.get("content-type") ?? "image/jpeg",
      "cache-control": "private, max-age=3600",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'",
    },
  });
});
