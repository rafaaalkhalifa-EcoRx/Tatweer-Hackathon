import { describe, expect, it } from "vitest";
import { hashPassword, newToken, sha256, verifyPassword } from "@/lib/server/crypto";

describe("password hashing", () => {
  it("never stores the plaintext and verifies the right password", async () => {
    const h = await hashPassword("correct horse 42");
    expect(h).not.toContain("correct horse 42");
    expect(h.startsWith("scrypt$16384$8$1$")).toBe(true);
    expect(await verifyPassword("correct horse 42", h)).toBe(true);
  });

  it("rejects a wrong password", async () => {
    const h = await hashPassword("correct horse 42");
    expect(await verifyPassword("correct horse 43", h)).toBe(false);
  });

  it("salts every hash", async () => {
    expect(await hashPassword("same-pass-1")).not.toBe(await hashPassword("same-pass-1"));
  });

  it("returns false for malformed stored values instead of throwing", async () => {
    expect(await verifyPassword("x", "")).toBe(false);
    expect(await verifyPassword("x", "scrypt$abc")).toBe(false);
    expect(await verifyPassword("x", "bcrypt$1$2$3$4$5")).toBe(false);
  });
});

describe("tokens", () => {
  it("hashes with sha256 hex", () => {
    expect(sha256("a")).toBe("ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb");
  });

  it("creates unique url-safe 32-byte tokens", () => {
    const set = new Set(Array.from({ length: 1000 }, () => newToken()));
    expect(set.size).toBe(1000);
    for (const t of Array.from(set).slice(0, 20)) expect(t).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });
});
