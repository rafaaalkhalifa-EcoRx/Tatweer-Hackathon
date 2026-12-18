"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthShell, textLink } from "../../auth-shell";
import { FormAlert, PasswordInput } from "@/components/form";
import { useS } from "@/components/providers";
import { useSession } from "@/components/session";
import { Btn } from "@/components/ui";
import { api } from "@/lib/client/api";
import { errorText, fieldMessages, zodFields } from "@/lib/client/errors";
import { accountStrings } from "@/lib/strings/account";
import { resetSchema } from "@/lib/validation";

export function ResetForm({ token }: { token: string }) {
  const s = useS(accountStrings);
  const router = useRouter();
  const { refresh } = useSession();
  const [f, setF] = useState({ password: "", confirm: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const parsed = resetSchema.safeParse({ ...f, token });
    if (!parsed.success) return setErrs(fieldMessages(zodFields(parsed.error), s.errors));
    setErrs({});
    setBusy(true);
    const r = await api("/api/auth/reset", { body: { ...f, token } });
    setBusy(false);
    if (r.ok) {
      await refresh();
      router.push("/account?reset=1");
    } else setErr(r.error === "invalid_token" ? s.reset.invalid : errorText(r.error, s.errors));
  }

  return (
    <AuthShell
      title={s.reset.title}
      foot={
        <Link href="/forgot" className={textLink}>
          {s.forgot.submit}
        </Link>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        {err && <FormAlert>{err}</FormAlert>}
        <PasswordInput label={s.account.newPassword} hint={s.signup.passwordHint} autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} error={errs.password} show={s.show} hide={s.hide} />
        <PasswordInput label={s.signup.confirm} autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} error={errs.confirm} show={s.show} hide={s.hide} />
        <Btn type="submit" className="w-full" disabled={busy} aria-busy={busy}>
          {busy ? s.working : s.reset.submit}
        </Btn>
      </form>
    </AuthShell>
  );
}
