import type { z } from "zod";

type ErrStrings = Record<string, string> & { required: string; server_error: string; network: string };

const FIELD_DEFAULT: Record<string, string> = { email: "email", mobile: "mobile", fullName: "fullName" };

/** Turns zod issues or server field errors into translated, per-field messages. */
export function fieldMessages(fields: Record<string, string>, s: ErrStrings): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, code] of Object.entries(fields)) {
    out[k] = s[code] ?? s[FIELD_DEFAULT[k] ?? ""] ?? s.required;
  }
  return out;
}

export function zodFields(err: z.ZodError): Record<string, string> {
  const f: Record<string, string> = {};
  for (const i of err.issues) {
    const k = i.path.join(".");
    if (!f[k]) f[k] = i.message;
  }
  return f;
}

export function errorText(code: string | null, s: ErrStrings) {
  return code ? (s[code] ?? s.server_error) : null;
}
