import { describe, expect, it } from "vitest";
import { buildCsp, STATIC_HEADERS } from "@/lib/security-headers";

describe("buildCsp", () => {
  const csp = buildCsp("abc123", false);
  it("allows scripts only by nonce in production", () => {
    expect(csp).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(csp).not.toContain("unsafe-eval");
  });
  it("blocks framing, plugins and foreign form targets", () => {
    for (const d of ["frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "default-src 'self'"]) expect(csp).toContain(d);
  });
  it("adds unsafe-eval only in development", () => {
    expect(buildCsp("n", true)).toContain("'unsafe-eval'");
  });
  it("is a single line", () => {
    expect(csp).not.toMatch(/\n/);
  });
});

describe("STATIC_HEADERS", () => {
  const h = Object.fromEntries(STATIC_HEADERS.map((x) => [x.key, x.value]));
  it("sets the hardening headers", () => {
    expect(h["Strict-Transport-Security"]).toMatch(/max-age=\d{8}/);
    expect(h["X-Content-Type-Options"]).toBe("nosniff");
    expect(h["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["X-Frame-Options"]).toBe("DENY");
    expect(h["Permissions-Policy"]).toContain("camera=(self)");
    expect(h["Permissions-Policy"]).toContain("geolocation=()");
  });
});
