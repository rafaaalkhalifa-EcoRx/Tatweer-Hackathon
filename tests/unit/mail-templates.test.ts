import { describe, expect, it } from "vitest";
import { resetEmail, statusEmail, verifyEmail } from "@/lib/server/mail-templates";

describe("mail templates", () => {
  it("escapes user-provided names in HTML", () => {
    const m = verifyEmail({ name: '<img src=x onerror="a">', url: "https://ecorx.example/verify/abc" });
    expect(m.html).not.toContain("<img src=x");
    expect(m.html).toContain("&lt;img");
  });

  it("includes the link in both the HTML and text parts, in English and Arabic", () => {
    const m = resetEmail({ name: "Duaa", url: "https://ecorx.example/reset/tok" });
    expect(m.text).toContain("https://ecorx.example/reset/tok");
    expect(m.html).toContain('href="https://ecorx.example/reset/tok"');
    expect(m.html).toContain('dir="rtl"');
    expect(m.subject).toMatch(/EcoRx/);
  });

  it("describes a status change without implying acceptance", () => {
    const m = statusEmail({ name: "Ali", itemId: "ERX-DXB-ABC234", itemName: "Paracetamol", status: "eligible_referral", note: "Sealed", url: "https://x/items/ERX-DXB-ABC234" });
    expect(m.subject).toContain("ERX-DXB-ABC234");
    expect(m.text).toContain("Eligible for referral to an authorized partner");
    expect(m.text).toContain("It does not mean that EcoRx has accepted, collected or approved the item");
  });
});
