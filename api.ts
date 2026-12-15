import "server-only";

export const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || "dhafra2026";

export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

export function isAdmin(req: Request) {
  return req.headers.get("x-admin-key") === ADMIN_PASSCODE;
}

// Tiny in-memory limiter (per server instance) to stop accidental floods.
const hits = new Map<string, number[]>();
export function rateLimited(req: Request, limit = 20, windowMs = 60_000) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > limit;
}
