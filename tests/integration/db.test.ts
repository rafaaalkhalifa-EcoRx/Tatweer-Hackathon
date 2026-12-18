import { describe, expect, it } from "vitest";
import { bootstrap, ensure, sql } from "@/lib/server/db";

describe("database bootstrap", () => {
  it("creates tables and copies legacy records without duplicating on re-run", async () => {
    await ensure();
    const count = async () => ((await sql()`SELECT count(*)::int AS n FROM erx3_items`) as { n: number }[])[0].n;
    const first = await count();
    expect(first).toBeGreaterThan(0);
    const legacy = ((await sql()`SELECT count(*)::int AS n FROM erx2_records`) as { n: number }[])[0].n;
    const copied = ((await sql()`SELECT count(*)::int AS n FROM erx3_items i JOIN erx2_records r ON r.id = i.id`) as { n: number }[])[0].n;
    expect(copied).toBe(legacy);
    const demoCons = ((await sql()`SELECT count(*)::int AS n FROM erx3_items WHERE sample AND kind = 'consumable'`) as { n: number }[])[0].n;
    expect(demoCons).toBe(10);
    await bootstrap();
    expect(await count()).toBe(first);
  });
});
