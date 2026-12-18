import { exportCsv } from "@/lib/server/admin";
import { route } from "@/lib/server/http";
import { requireRole } from "@/lib/server/session";

export const GET = route(async (req: Request) => {
  await requireRole("admin", "reviewer_demo");
  const demo = new URL(req.url).searchParams.get("demo") === "1";
  const csv = await exportCsv(demo);
  const day = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="ecorx-statistics-${day}.csv"`,
      "cache-control": "no-store",
    },
  });
});
