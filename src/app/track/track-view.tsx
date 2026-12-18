"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormAlert, TextInput } from "@/components/form";
import { useS, useT } from "@/components/providers";
import { StatusChip, useDate } from "@/components/status-chip";
import { Btn, Page, PageHead, linkBtn } from "@/components/ui";
import type { Status } from "@/lib/domain";
import { ELIGIBLE_MEANING, STATUS_LABEL } from "@/lib/strings/status";

const S = {
  en: {
    title: "Track an item",
    lead: "Enter the reference printed on your confirmation, for example ERX-AUH-7K2M9Q.",
    label: "Reference number",
    submit: "Find",
    invalid: "References look like ERX-AUH-7K2M9Q.",
    notFound: "We couldn't show an item with this reference. Items registered with an account are visible only to their owner. Sign in to see yours.",
    signin: "Sign in",
    status: "Status",
    submitted: "Submitted",
    updated: "Last update",
    publicNote: "This record was made before accounts existed, so its status is public. No personal data was ever collected for it.",
    another: "Track another item",
  },
  ar: {
    title: "تتبّع غرضاً",
    lead: "اكتب الرقم المرجعي الموجود في تأكيد الإرسال، مثلاً ERX-AUH-7K2M9Q.",
    label: "الرقم المرجعي",
    submit: "بحث",
    invalid: "يبدو الرقم المرجعي هكذا: ERX-AUH-7K2M9Q.",
    notFound: "لا يمكن عرض غرض بهذا الرقم. الأغراض المسجّلة بحساب تظهر لصاحبها فقط. سجّل الدخول لعرض أغراضك.",
    signin: "تسجيل الدخول",
    status: "الحالة",
    submitted: "تاريخ الإرسال",
    updated: "آخر تحديث",
    publicNote: "سُجّل هذا الغرض قبل إطلاق الحسابات، لذلك حالته عامة. لم تُجمع له أي بيانات شخصية.",
    another: "تتبّع غرضاً آخر",
  },
};

const REF = /^ERX-[A-Z]{3}-[A-Z0-9]{6}$/;

export function TrackSearch({ initial = "", notFound = false }: { initial?: string; notFound?: boolean }) {
  const s = useS(S);
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  return (
    <Page>
      <PageHead title={s.title} lead={s.lead} />
      <form
        className="mt-8 flex max-w-xl flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const ref = v.trim().toUpperCase();
          if (!REF.test(ref)) return setErr(s.invalid);
          router.push(`/track/${ref}`);
        }}
      >
        <div className="min-w-0 flex-1">
          <TextInput label={s.label} value={v} onChange={(e) => { setV(e.target.value); setErr(null); }} error={err} dir="ltr" autoCapitalize="characters" spellCheck={false} maxLength={20} />
        </div>
        <Btn type="submit" className={err ? "mb-7" : ""}>{s.submit}</Btn>
      </form>
      {notFound && (
        <div className="mt-6 max-w-xl space-y-4">
          <FormAlert tone="info">{s.notFound}</FormAlert>
          <Link href={`/signin?next=/track/${encodeURIComponent(initial)}`} className={linkBtn.secondary}>
            {s.signin}
          </Link>
        </div>
      )}
    </Page>
  );
}

export function PublicRecord({ id, name, status, createdAt, updatedAt }: { id: string; name: string; status: Status; createdAt: string; updatedAt: string }) {
  const s = useS(S);
  const { lang } = useT();
  const fmt = useDate();
  return (
    <Page>
      <p className="font-mono text-[14px] text-ink-3" dir="ltr">{id}</p>
      <h1 className="mt-1 text-[30px] font-medium text-ink" dir="auto">{name}</h1>
      <dl className="mt-8 max-w-xl divide-y divide-line rounded-2xl border border-line bg-card">
        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <dt className="text-ink-3">{s.status}</dt>
          <dd className="flex flex-col items-end gap-1 text-end"><StatusChip status={status} /><span className="text-[14px] text-ink-2">{STATUS_LABEL[lang][status]}</span></dd>
        </div>
        <div className="flex justify-between gap-4 px-5 py-4"><dt className="text-ink-3">{s.submitted}</dt><dd className="text-ink">{fmt(createdAt)}</dd></div>
        <div className="flex justify-between gap-4 px-5 py-4"><dt className="text-ink-3">{s.updated}</dt><dd className="text-ink">{fmt(updatedAt)}</dd></div>
      </dl>
      {(status === "eligible_referral" || status === "referred") && <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-ink-2">{ELIGIBLE_MEANING[lang]}</p>}
      <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-ink-3">{s.publicNote}</p>
      <Link href="/track" className={`${linkBtn.secondary} mt-8`}>{s.another}</Link>
    </Page>
  );
}
