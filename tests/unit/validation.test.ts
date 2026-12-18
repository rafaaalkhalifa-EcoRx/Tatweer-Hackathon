import { describe, expect, it } from "vitest";
import { passwordIssue, profileSchema, signinSchema, signupSchema } from "@/lib/validation";

const ok = {
  fullName: "Duaa Suliman",
  email: "Duaa@Example.com ",
  mobile: "+971 50 123 4567",
  password: "greenmeds2026",
  confirm: "greenmeds2026",
  userType: "individual",
  emirate: "abu_dhabi",
  area: "madinat_zayed",
};

describe("signupSchema", () => {
  it("accepts a valid sign-up and normalises the email", () => {
    const r = signupSchema.safeParse(ok);
    expect(r.success).toBe(true);
    expect(r.success && r.data.email).toBe("duaa@example.com");
  });

  it("accepts an Arabic full name", () => {
    expect(signupSchema.safeParse({ ...ok, fullName: "دعاء سليمان" }).success).toBe(true);
  });

  it("rejects short passwords and passwords without a digit or letter", () => {
    expect(passwordIssue("short1")).toBe("too_short");
    expect(passwordIssue("onlyletterspass")).toBe("needs_digit");
    expect(passwordIssue("1234567890123")).toBe("needs_letter");
    expect(signupSchema.safeParse({ ...ok, password: "short1", confirm: "short1" }).success).toBe(false);
  });

  it("rejects a confirmation that does not match", () => {
    const r = signupSchema.safeParse({ ...ok, confirm: "greenmeds2027" });
    expect(r.success).toBe(false);
    expect(!r.success && r.error.issues[0].path).toEqual(["confirm"]);
  });

  it("rejects an area outside the chosen emirate", () => {
    expect(signupSchema.safeParse({ ...ok, emirate: "dubai", area: "madinat_zayed" }).success).toBe(false);
  });

  it("accepts a mobile typed in Arabic-Indic digits and stores it in Latin digits", () => {
    const r = signupSchema.safeParse({ ...ok, mobile: "+٩٧١ ٥٠ ١٢٣ ٤٥٦٧" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.mobile).toBe("+971 50 123 4567");
  });
  it("rejects malformed mobiles and emails", () => {
    expect(signupSchema.safeParse({ ...ok, mobile: "abc" }).success).toBe(false);
    expect(signupSchema.safeParse({ ...ok, email: "not-an-email" }).success).toBe(false);
  });

  it("rejects passwords longer than 200 characters", () => {
    const long = "a1".repeat(101);
    expect(signupSchema.safeParse({ ...ok, password: long, confirm: long }).success).toBe(false);
  });
});

describe("signinSchema and profileSchema", () => {
  it("requires email and password", () => {
    expect(signinSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
    expect(signinSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });

  it("validates profile edits with the same rules", () => {
    expect(profileSchema.safeParse({ fullName: "A", mobile: ok.mobile, userType: "individual", emirate: "dubai", area: "deira" }).success).toBe(false);
    expect(profileSchema.safeParse({ fullName: "Ali Hassan", mobile: ok.mobile, userType: "charity_partner", emirate: "dubai", area: "deira" }).success).toBe(true);
  });
});
