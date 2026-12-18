"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AuthShell, textLink } from "../auth-shell";
import { FormAlert, PasswordInput, PlaceFields, SelectInput, TextInput } from "@/components/form";
import { useS } from "@/components/providers";
import { useSession, type SessionUser } from "@/components/session";
import { Btn } from "@/components/ui";
import { api } from "@/lib/client/api";
import { errorText, fieldMessages, zodFields } from "@/lib/client/errors";
import { USER_TYPES, type UserType } from "@/lib/domain";
import { accountStrings } from "@/lib/strings/account";
import type { Area, Emirate } from "@/lib/types";
import { signupSchema } from "@/lib/validation";

export function SignupForm() {
  const s = useS(accountStrings);
  const router = useRouter();
  const { setUser } = useSession();
  const [f, setF] = useState({
    fullName: "",
    email: "",
    mobile: "",
    password: "",
    confirm: "",
    userType: "individual" as UserType,
    emirate: "abu_dhabi" as Emirate,
    area: "madinat_zayed" as Area,
  });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((p) => ({ ...p, [k]: v }));
    if (errs[k]) setErrs((e) => ({ ...e, [k]: "" }));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setFormErr(null);
    const parsed = signupSchema.safeParse(f);
    if (!parsed.success) {
      setErrs(fieldMessages(zodFields(parsed.error), s.errors));
      setFormErr(s.errors.summary);
      top.current?.focus();
      return;
    }
    setBusy(true);
    const r = await api<{ user: SessionUser }>("/api/auth/signup", { body: f });
    setBusy(false);
    if (r.ok && r.data) {
      setUser(r.data.user);
      router.push("/account");
      return;
    }
    if (r.error === "validation") {
      setErrs(fieldMessages(r.fields, s.errors));
      setFormErr(s.errors.summary);
    } else if (r.error === "email_taken") {
      setErrs({ email: s.errors.email_taken });
      setFormErr(s.errors.email_taken);
    } else setFormErr(errorText(r.error, s.errors));
    top.current?.focus();
  }

  return (
    <AuthShell
      title={s.signup.title}
      lead={s.signup.lead}
      foot={
        <>
          {s.signup.have}{" "}
          <Link href="/signin" className={textLink}>
            {s.signup.signin}
          </Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <div ref={top} tabIndex={-1} className="outline-none">
          {formErr && <FormAlert>{formErr}</FormAlert>}
        </div>
        <TextInput label={s.signup.fullName} name="name" autoComplete="name" value={f.fullName} onChange={(e) => set("fullName", e.target.value)} error={errs.fullName} required maxLength={80} />
        <TextInput label={s.signup.email} type="email" name="email" autoComplete="email" inputMode="email" dir="ltr" value={f.email} onChange={(e) => set("email", e.target.value)} error={errs.email} required maxLength={254} />
        <TextInput
          label={s.signup.mobile}
          hint={s.signup.mobileHint}
          type="tel"
          name="tel"
          autoComplete="tel"
          inputMode="tel"
          dir="ltr"
          value={f.mobile}
          onChange={(e) => set("mobile", e.target.value)}
          error={errs.mobile}
          required
          maxLength={20}
        />
        <SelectInput label={s.signup.userType} value={f.userType} onChange={(e) => set("userType", e.target.value as UserType)}>
          {USER_TYPES.map((u) => (
            <option key={u} value={u}>
              {s.userTypes[u]}
            </option>
          ))}
        </SelectInput>
        <PlaceFields
          emirate={f.emirate}
          area={f.area}
          labels={{ emirate: s.signup.emirate, area: s.signup.area }}
          errors={{ area: errs.area }}
          onChange={(emirate, area) => setF((p) => ({ ...p, emirate, area }))}
        />
        <PasswordInput
          label={s.signup.password}
          hint={s.signup.passwordHint}
          name="new-password"
          autoComplete="new-password"
          value={f.password}
          onChange={(e) => set("password", e.target.value)}
          error={errs.password}
          show={s.show}
          hide={s.hide}
          required
          maxLength={200}
        />
        <PasswordInput
          label={s.signup.confirm}
          name="confirm-password"
          autoComplete="new-password"
          value={f.confirm}
          onChange={(e) => set("confirm", e.target.value)}
          error={errs.confirm}
          show={s.show}
          hide={s.hide}
          required
          maxLength={200}
        />
        <p className="text-sm leading-relaxed text-ink-3">{s.signup.privacy}</p>
        <Btn type="submit" className="w-full" disabled={busy} aria-busy={busy}>
          {busy ? s.working : s.signup.submit}
        </Btn>
      </form>
    </AuthShell>
  );
}
