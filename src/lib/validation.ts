import { latinDigits } from "./submission-schema";
import { z } from "zod";
import { USER_TYPES } from "./domain";
import { AREAS, EMIRATES, EMIRATE_AREAS } from "./types";

export type PasswordIssue = "too_short" | "too_long" | "needs_digit" | "needs_letter";

export function passwordIssue(pw: string): PasswordIssue | null {
  if (pw.length < 10) return "too_short";
  if (pw.length > 200) return "too_long";
  if (!/\p{N}/u.test(pw)) return "needs_digit";
  if (!/\p{L}/u.test(pw)) return "needs_letter";
  return null;
}

const password = z.string().superRefine((v, ctx) => {
  const issue = passwordIssue(v);
  if (issue) ctx.addIssue({ code: "custom", message: issue });
});

export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email());

const fullName = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(/^[\p{L}\p{M}' .-]+$/u);

const mobile = z
  .string()
  .trim()
  .transform(latinDigits)
  .pipe(z.string()
  .regex(/^\+?[0-9][0-9 ()-]{6,18}[0-9]$/)
  .refine((v) => v.replace(/\D/g, "").length >= 8 && v.replace(/\D/g, "").length <= 15));

const place = {
  emirate: z.enum(EMIRATES),
  area: z.enum(AREAS),
};
const areaInEmirate = (d: { emirate: (typeof EMIRATES)[number]; area: (typeof AREAS)[number] }) =>
  d.area === "other" || (EMIRATE_AREAS[d.emirate] as readonly string[]).includes(d.area);

export const signupSchema = z
  .object({
    fullName,
    email: emailField,
    mobile,
    password,
    confirm: z.string(),
    userType: z.enum(USER_TYPES),
    ...place,
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "mismatch" })
  .refine(areaInEmirate, { path: ["area"], message: "area" });

export const signinSchema = z.object({
  email: emailField,
  password: z.string().min(1).max(200),
});

export const profileSchema = z
  .object({ fullName, mobile, userType: z.enum(USER_TYPES), ...place })
  .refine(areaInEmirate, { path: ["area"], message: "area" });

export const changePasswordSchema = z
  .object({ current: z.string().min(1).max(200), password, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "mismatch" });

export const resetSchema = z
  .object({ token: z.string().min(20).max(100), password, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "mismatch" });

export const forgotSchema = z.object({ email: emailField });
