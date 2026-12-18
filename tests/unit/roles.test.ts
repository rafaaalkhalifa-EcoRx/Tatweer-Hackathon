import { describe, expect, it } from "vitest";
import { effectiveRole, roleFor } from "@/lib/server/roles";

describe("roleFor", () => {
  const env = { ADMIN_EMAILS: " Owner@EcoRx.org , second@example.com", DEMO_REVIEWER_EMAIL: "judge@example.com" };

  it("grants admin to listed emails, case and space insensitive", () => {
    expect(roleFor("owner@ecorx.org", env)).toBe("admin");
    expect(roleFor("SECOND@example.com", env)).toBe("admin");
  });

  it("grants the demo reviewer role only to the configured address", () => {
    expect(roleFor("judge@example.com", env)).toBe("reviewer_demo");
  });

  it("defaults to user, including when nothing is configured", () => {
    expect(roleFor("someone@example.com", env)).toBe("user");
    expect(roleFor("owner@ecorx.org", {})).toBe("user");
  });

  it("does not match partial addresses", () => {
    expect(roleFor("xowner@ecorx.org", env)).toBe("user");
  });
});

describe("effectiveRole", () => {
  const env = { ADMIN_EMAILS: "owner@ecorx.org", DEMO_REVIEWER_EMAIL: "judge@example.com" };
  it("withholds configured roles until the address is verified", () => {
    expect(effectiveRole("owner@ecorx.org", false, env)).toBe("user");
    expect(effectiveRole("judge@example.com", false, env)).toBe("user");
  });
  it("grants configured roles once verified", () => {
    expect(effectiveRole("owner@ecorx.org", true, env)).toBe("admin");
    expect(effectiveRole("judge@example.com", true, env)).toBe("reviewer_demo");
  });
});
