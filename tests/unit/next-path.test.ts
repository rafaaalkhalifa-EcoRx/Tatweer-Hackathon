import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/client/next-path";

describe("safeNext", () => {
  it("allows same-site paths", () => expect(safeNext("/donate?x=1")).toBe("/donate?x=1"));
  it("blocks open redirects", () => {
    for (const v of ["//evil.com", "https://evil.com", "/\\evil.com", "javascript:alert(1)", "", null, "/\t/evil.com", "/\n/evil.com", "/\r//evil.com", "/%09/evil.com"]) expect(safeNext(v)).toBe("/account");
  });
});
