"use client";
import Link from "next/link";
import { useState } from "react";
import { AuthShell, textLink } from "../auth-shell";
import { FormAlert, TextInput } from "@/components/form";
import { useS } from "@/components/providers";
import { useSession } from "@/components/session";
import { Btn } from "@/components/ui";
import { api } from "@/lib/client/api";
import { errorText } from "@/lib/client/errors";
import { accountStrings } from "@/lib/strings/account";
import { forgotSchema } from "@/lib/validation";

export function ForgotForm() {
  const s = useS(accountStrings);
  const { mail } = useSession();
  const [email, setEmail] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!forgotSchema.safeParse({ email }).success) return setErr(s.errors.email);
    setErr(null);
    setBusy(true);
    const r = await api("/api/auth/forgot", { body: { email } });
    setBusy(false);
    if (r.ok) setSent(true);
    else setErr(errorText(r.error, s.errors));
  }

  return (
    <AuthShell
      title={s.forgot.title}
      lead={mail ? s.forgot.lead : s.forgot.offline}
      foot={
        <Link href="/signin" className={textLink}>
          {s.forgot.back}
        </Link>
      }
    >
      {!mail ? (
        <a href="mailto:ecorx23@gmail.com?subject=EcoRx%20password%20reset" className="inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-[15px] text-page transition-colors duration-150 hover:bg-ink/90">
          {s.forgot.contact}
        </a>
      ) : sent ? (
        <div className="space-y-4">
          <FormAlert tone="ok">{s.forgot.sent}</FormAlert>
          <p className="text-sm leading-relaxed text-ink-3">{s.forgot.noMail}</p>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-5">
          <TextInput label={s.signup.email} type="email" name="email" autoComplete="email" inputMode="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} error={err} required />
          <Btn type="submit" className="w-full" disabled={busy} aria-busy={busy}>
            {busy ? s.working : s.forgot.submit}
          </Btn>
        </form>
      )}
    </AuthShell>
  );
}
