import { describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { ensure, sql } from "@/lib/server/db";
import { createUser, getUser, markEmailVerified } from "@/lib/server/users";

describe("configured roles", () => {
  it("are not granted to someone who signs up with an admin address they cannot verify", async () => {
    await ensure();
    const email = `int-admin-${randomUUID()}@example.com`;
    const before = process.env.ADMIN_EMAILS;
    process.env.ADMIN_EMAILS = `${before ?? ""},${email}`;
    try {
      const u = await createUser({ fullName: "Int Admin", email, mobile: "+971500000000", passwordHash: "x", userType: "individual", emirate: "dubai", area: "deira" });
      expect((await getUser(u.id))?.role).toBe("user");
      await markEmailVerified(u.id);
      expect((await getUser(u.id))?.role).toBe("admin");
      await sql()`DELETE FROM erx3_users WHERE id = ${u.id}`;
    } finally {
      process.env.ADMIN_EMAILS = before;
    }
  });
});
