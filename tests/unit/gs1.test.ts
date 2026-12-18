import { describe, expect, it } from "vitest";
import { gtinValid, parseGs1, parseLabel } from "@/lib/gs1";

const GS = "\u001d";

describe("parseGs1", () => {
  it("reads GTIN, expiry, batch and serial with FNC1 separators", () => {
    expect(parseGs1(`0106291100145010${GS}17280531${GS}10AB12C${GS}21XYZ789`)).toEqual({ gtin: "06291100145010", expiry: "2028-05-31", batch: "AB12C", serial: "XYZ789" });
  });
  it("reads fixed-length fields without separators and the ]d2 symbology prefix", () => {
    expect(parseGs1(`]d20106291100145010172805311022A9${GS}21S1`)).toMatchObject({ expiry: "2028-05-31", batch: "22A9", serial: "S1" });
  });
  it("reads the human-readable form printed under the code", () => {
    expect(parseGs1("(01)06291100145010(17)270300(10)LOT 5")).toEqual({ gtin: "06291100145010", expiry: "2027-03-31", batch: "LOT 5", serial: null });
  });
  it("treats day 00 as the last day of the month, including leap years", () => {
    expect(parseGs1("(17)280200")?.expiry).toBe("2028-02-29");
    expect(parseGs1("(17)270200")?.expiry).toBe("2027-02-28");
  });
  it("ignores plain text and numbers that only look like element strings", () => {
    expect(parseGs1("10023456")).toBeNull();
    expect(parseGs1("21 Panadol")).toBeNull();
    expect(parseGs1("0112345678901232")).toBeNull(); // bad check digit
    expect(parseGs1(`\u001d10023456`)?.batch).toBe("023456"); // leading FNC1 marks a GS1 code
  });
  it("reads predefined-length identifiers it does not need without stopping", () => {
    expect(parseGs1(`0106291100145010${GS}70032601011200${GS}10AB`)?.batch).toBe("AB");
    expect(parseGs1(`01062911001450103103000123${GS}10AB`)?.batch).toBe("AB");
  });
  it("uses the GS1 sliding century window", () => {
    expect(parseGs1("(17)760101")?.expiry).toBe("2076-01-01");
  });
  it("keeps only batch characters the form accepts", () => {
    expect(parseGs1("(10)AB_12+C")?.batch).toBe("AB12C");
  });
  it("rejects impossible dates and junk", () => {
    expect(parseGs1("(17)281340")?.expiry ?? null).toBeNull();
    expect(parseGs1("hello world")).toBeNull();
    expect(parseGs1("")).toBeNull();
    expect(parseGs1("01123")).toBeNull();
  });
  it("ignores application identifiers it does not need", () => {
    expect(parseGs1(`010629110014501011260101${GS}17280531`)).toMatchObject({ expiry: "2028-05-31" });
  });
  it("trims batch to the field's 20 character limit", () => {
    expect(parseGs1(`(10)${"A".repeat(30)}`)?.batch).toHaveLength(20);
  });
});

describe("gtinValid", () => {
  it("checks the GS1 check digit", () => {
    expect(gtinValid("06291100145010")).toBe(true);
    expect(gtinValid("06291100145017")).toBe(false);
    expect(gtinValid("abc")).toBe(false);
  });
});

describe("parseLabel", () => {
  it("accepts a label URL or a bare reference and returns the reference", () => {
    expect(parseLabel("https://ecorx-aldhafra.vercel.app/partner/ERX-AUH-7KQ2MP")).toBe("ERX-AUH-7KQ2MP");
    expect(parseLabel(" erx-auh-7kq2mp ")).toBe("ERX-AUH-7KQ2MP");
    expect(parseLabel("https://evil.example/partner/ERX-AUH-7KQ2MP")).toBe("ERX-AUH-7KQ2MP");
    expect(parseLabel("https://ecorx-aldhafra.vercel.app/r/ERX-AUH-7KQ2MP")).toBe("ERX-AUH-7KQ2MP");
    expect(parseLabel("javascript:alert(1)")).toBeNull();
    expect(parseLabel("ERX-AUH-7KQ2MP/../../admin")).toBeNull();
  });
});
