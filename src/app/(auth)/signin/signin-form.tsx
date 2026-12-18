"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { AuthShell, textLink } from "../auth-shell";
import { FormAlert, PasswordInput, TextInput } from "@/components/form";
import { useS } from "@/components/providers";
import { useSession, type SessionUser } from "@/components/session";
import { Btn } from "@/components/ui";
import { api } from "@/lib/client/api";
import { errorText, fieldMessages, zodFields } from "@/lib/client/errors";
import { safeNext } from "@/lib/client/next-path";
import { accountStrings } from "@/lib/strings/account";
import { signinSchema } from "@/lib/validation";

export function SigninForm() {
  const s = useS(accountStrings);
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { setUser } = useSession();
  const [f, setF] = useState({ email: "", password: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setFormErr(null);
    const parsed = signinSchema.safeParse(f);
    if (!parsed.success) {
      setErrs(fieldMessages(zodFields(parsed.error), s.errors));
      top.current?.focus();
      return;
    }
    setErrs({});
    setBusy(true);
    const r = await api<{ user: SessionUser }>("/api/auth/signin", { body: f });
    if (r.ok && r.data) {
      setUser(r.data.user);
      router.push(next);
      return;
    }
    setBusy(false);
    setF((p) => ({ ...p, password: "" }));
    setFormErr(errorText(r.error, s.errors));
    top.current?.focus();
  }

  return (
    <AuthShell
      title={s.signin.title}
      lead={s.signin.lead}
      foot={
        <>
          {s.signin.none}{" "}
          <Link href="/signup" className={textLink}>
            {s.signin.create}
          </Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <div ref={top} tabIndex={-1} className="outline-none">
          {formErr && <FormAlert>{formErr}</FormAlert>}
        </div>
        <TextInput label={s.signup.email} type="email" name="email" autoComplete="username" inputMode="email" dir="ltr" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} error={errs.email} required />
        <PasswordInput label={s.signup.password} name="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} error={errs.password} show={s.show} hide={s.hide} required />
        <div className="flex justify-end">
          <Link href="/forgot" className={`text-[15px] ${textLink}`}>
            {s.signin.forgot}
          </Link>
        </div>
        <Btn type="submit" className="w-full" disabled={busy} aria-busy={busy}>
          {busy ? s.working : s.signin.submit}
        </Btn>
      </form>
    </AuthShell>
  );
}
