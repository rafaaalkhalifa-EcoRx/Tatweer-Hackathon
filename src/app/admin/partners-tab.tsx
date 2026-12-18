"use client";
import { useCallback, useEffect, useState } from "react";
import { FormAlert, FieldRow } from "@/components/form";
import { useS, useT } from "@/components/providers";
import { useDate } from "@/components/status-chip";
import { Btn, inputCls } from "@/components/ui";
import { api } from "@/lib/client/api";
import type { Emirate } from "@/lib/domain";
import type { PartnerStatus } from "@/lib/partners";
import type { Partner } from "@/lib/server/partners";
import { accountStrings } from "@/lib/strings/account";
import { adminStrings } from "@/lib/strings/admin";
import { partnerStrings } from "@/lib/strings/partner";

type Row = Partner & { contactName: string | null; contactEmail: string | null; active: number; completed: number };

const ACTIONS: Record<PartnerStatus, PartnerStatus[]> = {
  pending: ["approved", "rejected"],
  approved: ["suspended"],
  suspended: ["approved"],
  rejected: ["approved"],
};

const TONE: Record<PartnerStatus, string> = {
  pending: "bg-assess-soft text-assess",
  approved: "bg-accent-soft text-accent",
  rejected: "bg-sunk text-ink-2",
  suspended: "bg-sunk text-ink-2",
};

export function PartnersTab() {
  const p = useS(partnerStrings);
  const s = useS(adminStrings);
  const a = useS(accountStrings);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await api<{ partners: Row[] }>("/api/admin/partners");
    if (r.ok && r.data) setRows(r.data.partners);
    else setErr(s.errors.server_error);
  }, [s.errors.server_error]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  if (err) return <FormAlert>{err}</FormAlert>;
  if (!rows) return <p className="text-ink-2">{a.working}</p>;
  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-[20px] text-ink">{p.admin.title}</h2>
        <p className="mt-1 max-w-[680px] text-[15px] leading-relaxed text-ink-2">{p.admin.lead}</p>
      </div>
      {rows.length === 0 ? (
        <p className="text-ink-3">{p.admin.empty}</p>
      ) : (
        <ul className="space-y-4">
          {rows.map((r) => (
            <PartnerCard key={r.id} row={r} onChanged={load} />
          ))}
        </ul>
      )}
    </section>
  );
}

function PartnerCard({ row, onChanged }: { row: Row; onChanged: () => void }) {
  const p = useS(partnerStrings);
  const s = useS(adminStrings);
  const { t, lang } = useT();
  const fmt = useDate();
  const [to, setTo] = useState<PartnerStatus | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const label: Record<PartnerStatus, string> = { approved: row.status === "pending" ? p.admin.approve : p.admin.reinstate, rejected: p.admin.reject, suspended: p.admin.suspend, pending: "" };

  async function decide(e: React.FormEvent) {
    e.preventDefault();
    if (!to) return;
    setBusy(true);
    setErr(null);
    const r = await api(`/api/admin/partners/${encodeURIComponent(row.id)}`, { method: "PATCH", body: { to, reason } });
    setBusy(false);
    if (r.ok) {
      setTo(null);
      setReason("");
      onChanged();
    } else setErr(s.errors[(r.error ?? "server_error") as keyof typeof s.errors] ?? s.errors.server_error);
  }

  return (
    <li className="rounded-2xl border border-line bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[17px] text-ink" dir="auto">
            {row.organisation}
          </h3>
          <p className="mt-0.5 font-mono text-[12px] text-ink-3" dir="ltr">
            {row.id}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {row.sample && <span className="rounded bg-sunk px-1.5 text-[12px] text-ink-2">{p.admin.demo}</span>}
          <span className={`rounded-full px-2.5 py-0.5 text-[13px] ${TONE[row.status]}`}>{p.admin.status[row.status]}</span>
        </div>
      </div>
      <dl className="mt-4 grid gap-x-6 gap-y-2 text-[14px] sm:grid-cols-[auto_1fr]">
        <dt className="text-ink-3">{p.admin.licence}</dt>
        <dd className="text-ink" dir="auto">
          {row.licenceNo} · {p.authorities[row.authority]}
        </dd>
        <dt className="text-ink-3">{p.admin.serves}</dt>
        <dd className="text-ink">
          {p.kinds[row.accepts]} · {row.emirates.map((e) => t.opts.emirate[e as Emirate]).join(lang === "ar" ? "، " : ", ")}
        </dd>
        {row.contactEmail && (
          <>
            <dt className="text-ink-3">{p.admin.contact}</dt>
            <dd className="text-ink">
              <span dir="auto">{row.contactName}</span> · <span dir="ltr">{row.contactEmail}</span>
            </dd>
          </>
        )}
        <dt className="text-ink-3">{p.admin.referrals}</dt>
        <dd className="text-ink">
          {p.admin.active.replace("{n}", String(row.active))} · {p.admin.completed.replace("{n}", String(row.completed))}
        </dd>
        {row.note && (
          <>
            <dt className="text-ink-3">{p.apply.note}</dt>
            <dd className="text-ink-2" dir="auto">
              {row.note}
            </dd>
          </>
        )}
        {row.decisionReason && (
          <>
            <dt className="text-ink-3">{p.admin.reason}</dt>
            <dd className="text-ink-2" dir="auto">
              {row.decisionReason}
              {row.decidedAt && <span className="text-ink-3"> · {fmt(row.decidedAt, true)}</span>}
            </dd>
          </>
        )}
      </dl>
      {!row.sample && (
        <form onSubmit={decide} className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            {ACTIONS[row.status].map((k) => (
              <Btn key={k} type="button" variant={to === k ? "primary" : "secondary"} aria-pressed={to === k} onClick={() => setTo(to === k ? null : k)}>
                {label[k]}
              </Btn>
            ))}
          </div>
          {to && (
            <>
              <FieldRow id={`reason-${row.id}`} label={p.admin.reason} hint={p.admin.reasonHint}>
                <textarea id={`reason-${row.id}`} className={`${inputCls} h-20 py-3`} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} dir="auto" />
              </FieldRow>
              {err && <FormAlert>{err}</FormAlert>}
              <Btn type="submit" disabled={busy || reason.trim().length < 5}>
                {label[to]}
              </Btn>
            </>
          )}
        </form>
      )}
    </li>
  );
}
