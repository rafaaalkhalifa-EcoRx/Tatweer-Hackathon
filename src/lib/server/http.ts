import "server-only";
import { z } from "zod";
import { ensure, sql } from "./db";
import { HttpError } from "./session";

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "cache-control": "no-store" } });
}

/** Rejects cross-site state-changing requests. Browsers always send Origin on POST/PATCH/DELETE. */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) throw new HttpError(403, "bad_origin");
  try {
    if (new URL(origin).host !== host) throw new HttpError(403, "bad_origin");
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(403, "bad_origin");
  }
}

export async function readJson<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > 256 * 1024) throw new HttpError(413, "too_large");
  const body = await req.json().catch(() => {
    throw new HttpError(400, "bad_json");
  });
  const r = schema.safeParse(body);
  if (!r.success) {
    const fields = Object.fromEntries(r.error.issues.map((i) => [i.path.join("."), i.message]));
    throw Object.assign(new HttpError(422, "validation"), { fields });
  }
  return r.data;
}

export function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

/** Fixed-window counter stored in Postgres, so limits hold across serverless instances. */
export async function rateLimit(key: string, limit: number, windowSec: number) {
  await ensure();
  const q = sql();
  await q`CREATE TABLE IF NOT EXISTS erx3_rate (key text PRIMARY KEY, window_start timestamptz NOT NULL, hits integer NOT NULL)`;
  const rows = (await q`INSERT INTO erx3_rate (key, window_start, hits) VALUES (${key}, now(), 1)
    ON CONFLICT (key) DO UPDATE SET
      hits = CASE WHEN erx3_rate.window_start < now() - make_interval(secs => ${windowSec}) THEN 1 ELSE erx3_rate.hits + 1 END,
      window_start = CASE WHEN erx3_rate.window_start < now() - make_interval(secs => ${windowSec}) THEN now() ELSE erx3_rate.window_start END
    RETURNING hits`) as { hits: number }[];
  if (rows[0].hits > limit) throw new HttpError(429, "rate_limited");
}

/** Wraps a route handler: maps HttpError and unexpected failures to JSON responses. */
export function route<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof HttpError) {
        const fields = (e as HttpError & { fields?: unknown }).fields;
        return json({ error: e.code, ...(fields ? { fields } : {}) }, e.status);
      }
      console.error("route_error", e);
      return json({ error: "server_error" }, 500);
    }
  };
}

/** Base URL for links in emails. Never taken from request headers, so a forged Host cannot redirect reset links. */
export function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  const env = process.env.VERCEL_ENV;
  const host =
    env === "production"
      ? process.env.VERCEL_PROJECT_PRODUCTION_URL
      : process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL;
  return host ? `https://${host}` : `http://localhost:${process.env.PORT || 3000}`;
}
