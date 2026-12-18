"use client";
import type { Status } from "@/lib/domain";
import { STATUS_SHORT } from "@/lib/strings/status";
import { useT } from "./providers";

const TONE: Record<Status, string> = {
  submitted: "bg-raised text-ink border-line-2",
  under_assessment: "bg-assess-soft text-ink border-assess/30",
  info_required: "bg-assess-soft text-ink border-assess/50",
  eligible_referral: "bg-accent-soft text-ink border-accent/30",
  referred: "bg-accent-soft text-ink border-accent/50",
  not_eligible: "bg-dispose-soft text-ink border-dispose/30",
  closed: "bg-sunk text-ink-2 border-line-2",
};
const DOT: Record<Status, string> = {
  submitted: "bg-ink-3",
  under_assessment: "bg-assess",
  info_required: "bg-assess",
  eligible_referral: "bg-accent",
  referred: "bg-accent",
  not_eligible: "bg-dispose",
  closed: "bg-ink-3",
};

export function StatusChip({ status, long }: { status: Status; long?: string }) {
  const { lang } = useT();
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-2.5 py-1 text-[13px] ${TONE[status]}`} title={long}>
      <span className={`h-2 w-2 shrink-0 rounded-full ${DOT[status]}`} aria-hidden />
      {STATUS_SHORT[lang][status]}
    </span>
  );
}

export function useDate() {
  const { t } = useT();
  return (iso: string, withTime = false) =>
    new Intl.DateTimeFormat(t.locale, withTime ? { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dubai" } : { dateStyle: "medium", timeZone: "Asia/Dubai" }).format(new Date(iso));
}
