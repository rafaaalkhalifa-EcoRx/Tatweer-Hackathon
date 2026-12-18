import { connection } from "next/server";
import { route } from "@/lib/server/http";
import { impactStats } from "@/lib/server/impact";
import { EMIRATES, type Emirate } from "@/lib/types";

/** Public, aggregated and anonymous. */
export const GET = route(async (req: Request) => {
  await connection();
  const q = new URL(req.url).searchParams;
  const em = q.get("emirate");
  const emirate = em && (EMIRATES as readonly string[]).includes(em) ? (em as Emirate) : undefined;
  return Response.json(await impactStats(q.get("demo") === "1", emirate), { headers: { "cache-control": "public, s-maxage=60, stale-while-revalidate=300" } });
});
