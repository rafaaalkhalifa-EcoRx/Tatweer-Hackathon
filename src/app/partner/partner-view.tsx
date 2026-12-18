"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { FieldRow, FormAlert, SelectInput, TextInput } from "@/components/form";
import { Ranked } from "@/components/charts";
import { placeLabel } from "@/components/emirate";
import { LabelScanButton } from "@/components/label-scan";
import { useS, useT } from "@/components/providers";
import { useDate } from "@/components/status-chip";
import { Btn, Page, PageHead, inputCls } from "@/components/ui";
import { api } from "@/lib/client/api";
import { CONSUMABLES } from "@/lib/catalog/consumables";
import type { PartnerStats } from "@/lib/partner-stats";
import { EMIRATES, type Emirate } from "@/lib/domain";
import { AUTHORITIES, PARTNER_KINDS, type ReferralStatus } from "@/lib/partners";
import type { Partner } from "@/lib/server/partners";
import type { listReferralsFor } from "@/lib/server/referrals";
import { accountStrings } from "@/lib/strings/account";
import { donateStrings } from "@/lib/strings/donate";
import { partnerStrings } from "@/lib/strings/partner";

type Row = Awaited<ReturnType<typeof listReferralsFor>>[number];
type Tab = "new" | "active" | "done";
const TAB_OF: Record<ReferralStatus, Tab> = { pending: "new", accepted: "active", received: "active", declined: "done", recovered: "done", disposed: "done", withdrawn: "done" };

export function PartnerView() {
  const p = useS(partnerStrings);
  const a = useS(accountStrings);
  const [partner, setPartner] = useState<Partner | null | undefined>(undefined);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await api<{ partner: Partner | null }>("/api/partner");
    if (r.ok && r.data) setPartner(r.data.partner);
    else setErr(a.errors.server_error);
  }, [a.errors.server_error]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  return (
    <Page className="max-w-[1100px]">
      <PageHead title={partner?.status === "approved" ? partner.organisation : p.title} lead={partner?.status === "approved" ? p.status.approved : p.lead} />
      <div className="mt-8">
        {err && <FormAlert>{err}</FormAlert>}
        {partner === undefined && !err && <p className="text-ink-2">{a.working}</p>}
        {partner === null && <ApplyForm onSent={load} />}
        {partner && partner.status !== "approved" && (
          <div className="max-w-[640px] space-y-3 rounded-2xl border border-line bg-card p-6">
            <p className="text-[17px] text-ink" dir="auto">
              {partner.organisation}
            </p>
            <p className="text-[15px] text-ink-2">{p.status[partner.status]}</p>
            {partner.decisionReason && partner.status !== "pending" && (
              <p className="text-[15px] text-ink-2" dir="auto">
                {p.reason.replace("{reason}", partner.decisionReason)}
              </p>
            )}
            <p className="text-[14px] text-ink-3">{p.contact}</p>
          </div>
        )}
        {partner?.status === "approved" && (
          <>
            <Overview />
            <Referrals />
          </>
        )}
      </div>
    </Page>
  );
}

function ApplyForm({ onSent }: { onSent: () => void }) {
  const p = useS(partnerStrings);
  const a = useS(accountStrings);
  const { t } = useT();
  const [f, setF] = useState({ organisation: "", licenceNo: "", authority: "", emirates: [] as Emirate[], accepts: "both", note: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const ready = f.organisation.trim().length >= 2 && f.licenceNo.trim().length >= 2 && f.authority && f.emirates.length > 0;

  return (
    <form
      className="max-w-[640px] space-y-5 rounded-2xl border border-line bg-card p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!ready) return;
        setBusy(true);
        setErr(null);
        const r = await api("/api/partner", { body: f });
        setBusy(false);
        if (r.ok) onSent();
        else setErr(a.errors[(r.error ?? "server_error") as keyof typeof a.errors] ?? a.errors.server_error);
      }}
    >
      <div>
        <h2 className="text-[20px] text-ink">{p.apply.title}</h2>
        <p className="mt-1 text-[15px] leading-relaxed text-ink-2">{p.apply.lead}</p>
      </div>
      <TextInput label={p.apply.organisation} value={f.organisation} onChange={(e) => setF({ ...f, organisation: e.target.value })} maxLength={120} required autoComplete="organization" dir="auto" />
      <TextInput label={p.apply.licenceNo} hint={p.apply.licenceHint} value={f.licenceNo} onChange={(e) => setF({ ...f, licenceNo: e.target.value })} maxLength={60} required dir="ltr" />
      <SelectInput label={p.apply.authority} value={f.authority} onChange={(e) => setF({ ...f, authority: e.target.value })} required>
        <option value="" disabled>
          {p.apply.chooseAuthority}
        </option>
        {AUTHORITIES.map((k) => (
          <option key={k} value={k}>
            {p.authorities[k]}
          </option>
        ))}
      </SelectInput>
      <fieldset>
        <legend className="mb-2 block text-[15px] text-ink">{p.apply.emirates}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {EMIRATES.map((e) => (
            <label key={e} className="flex min-h-11 items-center gap-3 rounded-[10px] border border-line px-3 text-[15px] text-ink">
              <input
                type="checkbox"
                className="h-5 w-5 accent-[var(--color-accent)]"
                checked={f.emirates.includes(e)}
                onChange={(ev) => setF({ ...f, emirates: ev.target.checked ? [...f.emirates, e] : f.emirates.filter((x) => x !== e) })}
              />
              {t.opts.emirate[e]}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 block text-[15px] text-ink">{p.apply.accepts}</legend>
        <div className="space-y-2">
          {PARTNER_KINDS.map((k) => (
            <label key={k} className="flex min-h-11 items-center gap-3 rounded-[10px] border border-line px-3 text-[15px] text-ink">
              <input type="radio" name="accepts" className="h-5 w-5 accent-[var(--color-accent)]" checked={f.accepts === k} onChange={() => setF({ ...f, accepts: k })} />
              {p.kinds[k]}
            </label>
          ))}
        </div>
      </fieldset>
      <FieldRow id="partner-note" label={p.apply.note}>
        <textarea id="partner-note" className={`${inputCls} h-24 py-3`} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} maxLength={500} dir="auto" />
      </FieldRow>
      {err && <FormAlert>{err}</FormAlert>}
      <Btn type="submit" disabled={busy || !ready}>
        {busy ? a.working : p.apply.submit}
      </Btn>
    </form>
  );
}

function Referrals() {
  const p = useS(partnerStrings);
  const a = useS(accountStrings);
  const d = useS(donateStrings);
  const { t } = useT();
  const fmt = useDate();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [tab, setTab] = useState<Tab>("new");

  useEffect(() => {
    void api<{ referrals: Row[] }>("/api/partner/referrals").then((r) => setRows(r.ok && r.data ? r.data.referrals : []));
  }, []);

  if (!rows) return <p className="text-ink-2">{a.working}</p>;
  const shown = rows.filter((r) => TAB_OF[r.status] === tab);
  const count = (k: Tab) => rows.filter((r) => TAB_OF[r.status] === k).length;
  return (
    <section>
      <LabelScanButton />
      <div role="tablist" aria-label={p.title} className="mt-6 flex border-b border-line">
        {(["new", "active", "done"] as Tab[]).map((k) => (
          <button
            key={k}
            role="tab"
            id={`ptab-${k}`}
            aria-selected={tab === k}
            aria-controls="ppanel"
            onClick={() => setTab(k)}
            className={`-mb-px min-h-11 flex-1 whitespace-nowrap border-b-2 px-2 py-3 text-[15px] transition-colors duration-150 sm:flex-none sm:px-4 ${tab === k ? "border-accent text-ink" : "border-transparent text-ink-2 hover:text-ink"}`}
          >
            {p.tabs[k]} <span className="tnum text-ink-3">{count(k)}</span>
          </button>
        ))}
      </div>
      <div role="tabpanel" id="ppanel" aria-labelledby={`ptab-${tab}`} className="pt-5">
        {shown.length === 0 ? (
          <p className="text-ink-3">{p.empty[tab]}</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
            {shown.map((r) => (
              <li key={r.id}>
                <Link href={`/partner/${r.itemId}`} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-4 transition-colors duration-150 hover:bg-raised">
                  <div className="min-w-0">
                    <p className="text-[16px] text-ink" dir="auto">
                      {r.name} {r.strength && <span className="text-ink-2">{r.strength}</span>}
                    </p>
                    <p className="mt-0.5 text-[13px] text-ink-3">
                      <span className="font-mono" dir="ltr">
                        {r.itemId}
                      </span>{" "}
                      · {placeLabel(t, r.emirate as Emirate, r.area)} · {r.quantity} {d.cons.units[r.unit as keyof typeof d.cons.units] ?? r.unit}
                      {r.expiry && <> · {fmt(r.expiry)}</>}
                    </p>
                  </div>
                  <span className="text-[14px] text-ink-2">
                    {p.refStatus[r.status]} · {fmt(r.updatedAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}


function Overview() {
  const p = useS(partnerStrings);
  const { t, lang } = useT();
  const [st, setSt] = useState<PartnerStats | null>(null);
  useEffect(() => {
    void api<PartnerStats>("/api/partner/stats").then((r) => r.ok && r.data && setSt(r.data));
  }, []);
  if (!st || st.counts.total === 0) return null;
  const pct = st.acceptanceRate === null ? "—" : `${Math.round(st.acceptanceRate * 100)}%`;
  const days = st.medianDaysToAnswer === null ? "—" : p.overview.days.replace("{n}", new Intl.NumberFormat(t.locale, { maximumFractionDigits: 1 }).format(st.medianDaysToAnswer));
  const tiles: [string, string | number][] = [
    [p.overview.awaiting, st.counts.awaiting],
    [p.overview.inProgress, st.counts.inProgress],
    [p.overview.completed, st.counts.recovered + st.counts.disposed],
    [p.overview.acceptance, pct],
    [p.overview.answer, days],
  ];
  const label = (c: string) => {
    const cons = CONSUMABLES.find((x) => x.key === c);
    if (cons) return lang === "ar" ? cons.ar : cons.en;
    return t.opts.category[c as keyof typeof t.opts.category] ?? c;
  };
  return (
    <section aria-labelledby="overview-title" className="mb-8">
      <h2 id="overview-title" className="text-[20px] text-ink">
        {p.overview.title}
      </h2>
      <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-line ring-1 ring-line sm:grid-cols-5">
        {tiles.map(([k, v], i) => (
          <div key={k} className={`bg-card p-4 ${i === tiles.length - 1 ? "col-span-2 sm:col-span-1" : ""}`}>
            <dt className="text-[13px] leading-snug text-ink-2">{k}</dt>
            <dd className="tnum mt-2 text-[24px] text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      {st.byCategory.length > 0 && (
        <div className="mt-5 rounded-2xl border border-line bg-card p-5">
          <h3 className="mb-4 text-[16px] text-ink">{p.overview.categories}</h3>
          <Ranked rows={st.byCategory.slice(0, 6).map((c) => ({ label: label(c.category), value: c.count }))} />
        </div>
      )}
      <p className="mt-3 text-[13px] text-ink-3">{p.overview.note}</p>
    </section>
  );
}
