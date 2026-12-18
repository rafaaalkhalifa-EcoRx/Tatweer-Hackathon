import { describe, expect, it } from "vitest";
import { ensure, sql } from "@/lib/server/db";
import { impactStats } from "@/lib/server/impact";
import { createMethod, listMethods, setMethodStatus } from "@/lib/server/methods";
import { methodSchema } from "@/lib/methods";

const admin = { id: "admin-test", role: "admin" as const };
const input = (title: string) =>
  methodSchema.parse({ indicator: "packaging", title, unit: "kg", outcomes: ["recovered"], factors: [{ scope: "medicine", perPack: 0.02, perUnit: null }], source: "Test source for integration only, page 1", sourceUrl: "", notes: "" });

describe("methodologies", () => {
  it("only admins create and approve, and approving replaces the previous method", async () => {
    await ensure();
    // Tests share the database: start clean and always clean up.
    await sql()`DELETE FROM erx3_methods WHERE title LIKE 'INT packaging %'`;
    try {
    await expect(createMethod({ id: "u", role: "user" }, input("INT packaging A"))).rejects.toMatchObject({ status: 403 });
    const a = await createMethod(admin, input("INT packaging A"));
    const b = await createMethod(admin, input("INT packaging B"));
    expect(a.status).toBe("draft");
    let stats = await impactStats(false);
    expect(stats.environmental.find((e) => e.key === "packaging")?.state).toBe("not_yet_verified");

    await setMethodStatus(admin, a.id, "approved");
    stats = await impactStats(false);
    expect(stats.environmental.find((e) => e.key === "packaging")).toMatchObject({ state: "verified_method", unit: "kg" });
    await setMethodStatus(admin, b.id, "approved");
    const all = await listMethods();
    expect(all.find((m) => m.id === a.id)?.status).toBe("retired");
    expect(all.find((m) => m.id === b.id)?.status).toBe("approved");
    await expect(setMethodStatus(admin, a.id, "approved")).rejects.toMatchObject({ code: "invalid_transition" });
    await expect(setMethodStatus(admin, "MTH-DEMO", "retired")).rejects.toMatchObject({ status: 404 });

    // the demonstration method appears only with demonstration data
    expect((await impactStats(false)).environmental.find((e) => e.key === "waste_diverted")?.state).not.toBe("demonstration_method");
    expect((await impactStats(true)).environmental.find((e) => e.key === "waste_diverted")?.state).toBe("demonstration_method");

    } finally {
      await sql()`DELETE FROM erx3_methods WHERE title LIKE 'INT packaging %'`;
    }
  });
});
