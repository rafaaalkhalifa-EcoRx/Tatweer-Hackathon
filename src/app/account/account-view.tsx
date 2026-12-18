"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { FormAlert, PasswordInput, PlaceFields, SelectInput, TextInput } from "@/components/form";
import { useS } from "@/components/providers";
import { useSession, type SessionUser } from "@/components/session";
import { Btn, Page, PageHead, linkBtn } from "@/components/ui";
import { api } from "@/lib/client/api";
import { errorText, fieldMessages, zodFields } from "@/lib/client/errors";
import { USER_TYPES, type UserType } from "@/lib/domain";
import { accountStrings } from "@/lib/strings/account";
import { partnerStrings } from "@/lib/strings/partner";
import { changePasswordSchema, profileSchema } from "@/lib/validation";
import { AccountItems } from "./account-items";

type Tab = "items" | "profile" | "security";

export function AccountView() {
  const s = useS(accountStrings);
  const ps = useS(partnerStrings);
  const { user, loading } = useSession();
  const params = useSearchParams();
  const [tab, setTab] = useState<Tab>((params.get("tab") as Tab) || "items");
  if (loading || !user) return <Page><p className="text-ink-2">{s.working}</p></Page>;
  const tabs: Tab[] = ["items", "profile", "security"];
  return (
    <Page>
      <PageHead title={s.account.hello.replace("{name}", user.fullName.split(" ")[0])} lead={user.email}>
        <div className="flex flex-wrap gap-2">
          {(user.role === "admin" || user.role === "reviewer_demo") && (
            <Link href="/admin" className={linkBtn.secondary}>
              {s.account.admin}
            </Link>
          )}
          {user.role === "partner" && (
            <Link href="/partner" className={linkBtn.secondary}>
              {ps.nav}
            </Link>
          )}
          <SignOut label={s.account.signout} />
        </div>
      </PageHead>
      {params.get("reset") && <div className="mt-6"><FormAlert tone="ok">{s.reset.done}</FormAlert></div>}
      <VerifyBanner user={user} />
      {user.role === "user" && user.userType !== "individual" && (
        <p className="mt-6 text-[15px] text-ink-2">
          {ps.become}{" "}
          <Link href="/partner" className="text-accent underline-offset-2 hover:underline">
            {ps.nav}
          </Link>
        </p>
      )}
      <div role="tablist" aria-label={s.account.title} className="mt-8 flex border-b border-line">
        {tabs.map((k) => (
          <button
            key={k}
            role="tab"
            id={`tab-${k}`}
            aria-selected={tab === k}
            aria-controls={`panel-${k}`}
            onClick={() => setTab(k)}
            className={`-mb-px min-h-11 flex-1 whitespace-nowrap border-b-2 px-2 py-3 text-[15px] sm:flex-none sm:px-4 transition-colors duration-150 ${tab === k ? "border-accent text-ink" : "border-transparent text-ink-2 hover:text-ink"}`}
          >
            {s.account.tabs[k]}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="pt-8">
        {tab === "items" && <AccountItems />}
        {tab === "profile" && <ProfileForm user={user} />}
        {tab === "security" && <PasswordForm />}
      </div>
    </Page>
  );
}

function SignOut({ label }: { label: string }) {
  const { setUser } = useSession();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Btn
      variant="quiet"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await api("/api/auth/signout", { method: "POST", body: {} });
        setUser(null);
        router.push("/");
      }}
    >
      {label}
    </Btn>
  );
}

function VerifyBanner({ user }: { user: SessionUser }) {
  const s = useS(accountStrings);
  const { mail } = useSession();
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  const [err, setErr] = useState<string | null>(null);
  // Without an email service there is nothing to confirm, so nothing to ask of the user.
  if (user.emailVerified || !mail) return null;
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-assess/30 bg-assess-soft px-4 py-3 text-[15px] text-ink">
      <p>{mail ? s.verify.banner.replace("{email}", user.email) : s.verify.unavailable}</p>
      {mail && state !== "sent" && (
        <Btn
          variant="secondary"
          disabled={state === "busy"}
          onClick={async () => {
            setState("busy");
            const r = await api("/api/auth/resend", { method: "POST", body: {} });
            if (r.ok) setState("sent");
            else {
              setState("error");
              setErr(errorText(r.error, s.errors));
            }
          }}
        >
          {s.verify.resend}
        </Btn>
      )}
      {state === "sent" && <p role="status">{s.verify.resent}</p>}
      {err && <p role="alert" className="text-dispose">{err}</p>}
    </div>
  );
}

function ProfileForm({ user }: { user: SessionUser }) {
  const s = useS(accountStrings);
  const { setUser } = useSession();
  const [f, setF] = useState({ fullName: user.fullName, mobile: user.mobile, userType: user.userType, emirate: user.emirate, area: user.area });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = profileSchema.safeParse(f);
    if (!parsed.success) return setErrs(fieldMessages(zodFields(parsed.error), s.errors));
    setErrs({});
    setBusy(true);
    const r = await api<{ user: SessionUser }>("/api/account", { method: "PATCH", body: f });
    setBusy(false);
    if (r.ok && r.data) {
      setUser(r.data.user);
      setMsg({ tone: "ok", text: s.account.profileSaved });
    } else setMsg({ tone: "error", text: errorText(r.error, s.errors) ?? "" });
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-xl space-y-5">
      {msg && <FormAlert tone={msg.tone}>{msg.text}</FormAlert>}
      <TextInput label={s.signup.email} value={user.email} readOnly dir="ltr" hint={s.account.emailLocked} className="bg-raised" />
      <TextInput label={s.signup.fullName} autoComplete="name" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} error={errs.fullName} maxLength={80} />
      <TextInput label={s.signup.mobile} type="tel" autoComplete="tel" dir="ltr" value={f.mobile} onChange={(e) => setF({ ...f, mobile: e.target.value })} error={errs.mobile} maxLength={20} />
      <SelectInput label={s.signup.userType} value={f.userType} onChange={(e) => setF({ ...f, userType: e.target.value as UserType })}>
        {USER_TYPES.map((u) => (
          <option key={u} value={u}>
            {s.userTypes[u]}
          </option>
        ))}
      </SelectInput>
      <PlaceFields emirate={f.emirate} area={f.area} labels={{ emirate: s.signup.emirate, area: s.signup.area }} errors={{ area: errs.area }} onChange={(emirate, area) => setF({ ...f, emirate, area })} />
      <Btn type="submit" disabled={busy}>{busy ? s.working : s.account.save}</Btn>
    </form>
  );
}

function PasswordForm() {
  const s = useS(accountStrings);
  const [f, setF] = useState({ current: "", password: "", confirm: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = changePasswordSchema.safeParse(f);
    if (!parsed.success) return setErrs(fieldMessages(zodFields(parsed.error), s.errors));
    setErrs({});
    setBusy(true);
    const r = await api("/api/account/password", { body: f });
    setBusy(false);
    if (r.ok) {
      setF({ current: "", password: "", confirm: "" });
      setMsg({ tone: "ok", text: s.account.changed });
    } else setMsg({ tone: "error", text: errorText(r.error, s.errors) ?? "" });
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-xl space-y-5">
      {msg && <FormAlert tone={msg.tone}>{msg.text}</FormAlert>}
      <PasswordInput label={s.account.current} autoComplete="current-password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} error={errs.current} show={s.show} hide={s.hide} />
      <PasswordInput label={s.account.newPassword} hint={s.signup.passwordHint} autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} error={errs.password} show={s.show} hide={s.hide} />
      <PasswordInput label={s.signup.confirm} autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} error={errs.confirm} show={s.show} hide={s.hide} />
      <Btn type="submit" disabled={busy}>{busy ? s.working : s.account.save}</Btn>
    </form>
  );
}
