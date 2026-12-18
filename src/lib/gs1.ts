/** Reads the GS1 element strings printed in the DataMatrix on medicine packs. */

const GS = "\u001d";
/** Fixed-length application identifiers we may meet before the fields we need (AI → data length). */
const FIXED: Record<string, number> = { "00": 18, "01": 14, "02": 14, "03": 14, "04": 16, "11": 6, "12": 6, "13": 6, "15": 6, "16": 6, "17": 6, "18": 6, "19": 6, "20": 2 };
/** Four-digit identifiers with fixed data length: measures (31xx–36xx) and 7003 (expiry date and time). */
const fixed4 = (ai: string) => (/^3[1-6]\d\d$/.test(ai) ? 6 : ai === "7003" ? 10 : 0);
/** Three-digit location identifiers 410–417. */
const fixed3 = (ai: string) => (/^41[0-7]$/.test(ai) ? 13 : 0);
/** Variable-length identifiers we read, with their maximum length. */
const VARIABLE: Record<string, number> = { "10": 20, "21": 20, "22": 20, "240": 30, "241": 30, "710": 20, "711": 20, "712": 20, "713": 20, "714": 20 };

export interface Gs1Data {
  gtin: string | null;
  expiry: string | null;
  batch: string | null;
  serial: string | null;
}

export function gtinValid(gtin: string) {
  if (!/^\d{14}$/.test(gtin)) return false;
  const digits = gtin.split("").map(Number);
  const check = digits.pop()!;
  const sum = digits.reverse().reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

/** YYMMDD → YYYY-MM-DD with the GS1 sliding century window; day 00 means the last day of the month. */
function gs1Date(v: string, now: Date): string | null {
  if (!/^\d{6}$/.test(v)) return null;
  const yy = Number(v.slice(0, 2));
  const current = now.getUTCFullYear();
  const century = Math.floor(current / 100) * 100;
  const diff = yy - (current % 100);
  const year = diff >= 51 ? century - 100 + yy : diff <= -50 ? century + 100 + yy : century + yy;
  const month = Number(v.slice(2, 4));
  let day = Number(v.slice(4, 6));
  if (month < 1 || month > 12) return null;
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (day === 0) day = last;
  if (day > last) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Splits "(01)…(17)…" text or raw FNC1-separated data into AI/value pairs. */
function elements(raw: string): [string, string][] | null {
  const trimmed = raw.replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, "");
  const marked = /^(\]d2|\]C1|\]Q3|\u001d)/.test(trimmed);
  const text = trimmed.replace(/^(\]d2|\]C1|\]Q3)/, "");
  if (!text) return null;
  if (text.startsWith("(")) {
    const out: [string, string][] = [];
    const re = /\((\d{2,4})\)([^(]*)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) out.push([m[1], m[2].trim()]);
    return out.length ? out : null;
  }
  const out: [string, string][] = [];
  let i = 0;
  while (i < text.length) {
    if (text[i] === GS) {
      i++;
      continue;
    }
    const two = text.slice(i, i + 2);
    const three = text.slice(i, i + 3);
    const four = text.slice(i, i + 4);
    const len = fixed4(four) || fixed3(three);
    if (len) {
      const ai = fixed4(four) ? four : three;
      const value = text.slice(i + ai.length, i + ai.length + len);
      if (value.length !== len) return null;
      out.push([ai, value]);
      i += ai.length + len;
    } else if (two in FIXED) {
      const value = text.slice(i + 2, i + 2 + FIXED[two]);
      if (value.length !== FIXED[two]) return null;
      out.push([two, value]);
      i += 2 + FIXED[two];
    } else if (three in VARIABLE || two in VARIABLE) {
      const ai = three in VARIABLE ? three : two;
      const end = text.indexOf(GS, i);
      const stop = end === -1 ? text.length : end;
      out.push([ai, text.slice(i + ai.length, stop)]);
      i = stop;
    } else return out.length ? out : null;
  }
  if (!out.length) return null;
  // Raw text counts as a GS1 code only with a GS1 marker or a GTIN whose check digit is right.
  if (!marked && !(out[0][0] === "01" && gtinValid(out[0][1]))) return null;
  return out;
}

/** Keeps only characters the batch field accepts. */
const cleanBatch = (v: string) => v.replace(/[^\p{L}\p{N} ./-]/gu, "").trim().slice(0, 20);

export function parseGs1(raw: string, now = new Date()): Gs1Data | null {
  const els = elements(raw ?? "");
  if (!els) return null;
  const gtin = els.find(([ai]) => ai === "01");
  if (gtin && !gtinValid(gtin[1])) return null;
  const r: Gs1Data = { gtin: null, expiry: null, batch: null, serial: null };
  for (const [ai, v] of els) {
    if (ai === "01" && /^\d{14}$/.test(v)) r.gtin = v;
    else if (ai === "17") r.expiry = gs1Date(v, now);
    else if (ai === "10") r.batch = cleanBatch(v) || null;
    else if (ai === "21") r.serial = v.slice(0, 20) || null;
  }
  return r.gtin || r.expiry || r.batch || r.serial ? r : null;
}

/** Reads an EcoRx item label (its link or the bare reference) and returns the reference. */
export function parseLabel(raw: string): string | null {
  const v = (raw ?? "").trim().toUpperCase();
  const m = /^(?:HTTPS?:\/\/[^\s/]+\/(?:PARTNER|R)\/)?(ERX-[A-Z]{3}-[A-Z0-9]{6})$/.exec(v);
  return m ? m[1] : null;
}
