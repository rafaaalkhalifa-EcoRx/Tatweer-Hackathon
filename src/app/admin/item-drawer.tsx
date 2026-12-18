"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Details } from "@/app/items/[id]/item-view";
import { FieldRow, FormAlert, TextInput } from "@/components/form";
import { useS, useT } from "@/components/providers";
import { ScreeningPanel } from "@/components/screening-panel";
import { StatusChip, useDate } from "@/components/status-chip";
import { Btn, inputCls } from "@/components/ui";
import { api } from "@/lib/client/api";
import type { Outcome, Role, Status } from "@/lib/domain";
import type { ItemDetail } from "@/lib/server/items";
import { nextStatuses, reasonRequired } from "@/lib/status";
import { partnerServes, type PartnerKind, type PartnerStatus } from "@/lib/partners";
import { partnerStrings } from "@/lib/strings/partner";
import { accountStrings } from "@/lib/strings/account";
import { adminStrings } from "@/lib/strings/admin";
import { itemStrings } from "@/lib/strings/items";
import { STATUS_LABEL } from "@/lib/strings/status";

type Detail = ItemDetail & { owner: { name: string; email: string; mobile: string; userType: string } | null };

export function ItemDrawer({ id, role, onClose }: { id: string; role: Role; onClose: () => void }) {
  const s = useS(adminStrings);
  const it = useS(itemStrings);
  const acc = useS(accountStrings);
  const { lang } = useT();
  const fmt = useDate();
  const [d, setD] = useState<Detail | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const load = useCallback(async () => {
    const r = await api<Detail>(`/api/admin/items/${encodeURIComponent(id)}`);
    if (r.ok && r.data) setD(r.data);
    else setErr(s.errors[(r.error ?? "server_error") as keyof typeof s.errors] ?? s.errors.server_error);
  }, [id, s]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    closeRef.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = prev;
    };
  }, [load, onClose]);

  async function patch(body: object) {
    setErr(null);
    setMsg(null);
    const r = await api<Detail>(`/api/admin/items/${encodeURIComponent(id)}`, { method: "PATCH", body });
    if (r.ok) {
      await load();
      setMsg(s.detail.saved);
      window.dispatchEvent(new Event("erx:admin-changed"));
      return true;
    }
    setErr(s.errors[(r.error ?? "server_error") as keyof typeof s.errors] ?? s.errors.server_error);
    return false;
  }

  const canEdit = d && (role === "admin" || d.item.sample);

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <motion.div className="absolute inset-0 bg-ink/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onClose} />
      <motion.div
        initial={{ x: lang === "ar" ? "-100%" : "100%" }}
        animate={{ x: 0 }}
        transition={{ duration: 0.28 }}
        className="absolute inset-y-0 end-0 flex w-full max-w-[720px] flex-col bg-page shadow-[0_0_60px_-20px_rgba(31,27,22,0.5)]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-7">
          <div className="min-w-0">
            <p className="font-mono text-[13px] text-ink-3" dir="ltr">{id}</p>
            <h2 id="drawer-title" className="truncate text-[22px] text-ink" dir="auto">
              {d?.item.name ?? "…"}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="inline-flex h-9 shrink-0 items-center rounded-[10px] border border-line-2 bg-card px-3 text-[15px] text-ink transition-colors duration-150 hover:bg-raised"
          >
            {s.detail.close}
          </button>
        </div>
        <div className="flex-1 space-y-7 overflow-y-auto px-5 py-6 sm:px-7">
          {err && <FormAlert>{err}</FormAlert>}
          {msg && <FormAlert tone="ok">{msg}</FormAlert>}
          {!d ? (
            !err && <p className="text-ink-2">{acc.working}</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <StatusChip status={d.item.status} />
                <span className="text-[14px] text-ink-2">{STATUS_LABEL[lang][d.item.status]}</span>
              </div>
              {d.item.decisionReason && <p className="text-[15px] text-ink-2" dir="auto">{d.item.decisionReason}</p>}

              {canEdit && <Decision item={d.item} onSubmit={(to, reason, partnerId) => patch({ action: "status", to, reason, partnerId })} />}
              {d.referrals.length > 0 && <Referrals detail={d} canEdit={Boolean(canEdit)} onWithdraw={(reason) => patch({ action: "withdraw", reason })} />}
              {canEdit && (
                <div className="flex flex-wrap gap-3">
                  <Btn variant="secondary" onClick={() => patch({ action: "flag", flagged: !d.item.flagged, note: "" })}>
                    {d.item.flagged ? s.detail.unflag : s.detail.flag}
                  </Btn>
                </div>
              )}
              {canEdit && (d.item.status === "referred" || (d.item.status === "closed" && d.events.some((e) => e.to === "referred"))) && (
                <Outcomes outcome={d.outcome} onRecord={(step, note) => patch({ action: "outcome", step, note })} />
              )}

              <section>
                <h3 className="text-[16px] text-ink">{s.detail.donor}</h3>
                {d.owner ? (
                  <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[14px]">
                    <dt className="text-ink-3">{acc.signup.fullName}</dt>
                    <dd className="text-ink" dir="auto">{d.owner.name}</dd>
                    <dt className="text-ink-3">{acc.signup.email}</dt>
                    <dd className="text-ink" dir="ltr">{d.owner.email}</dd>
                    <dt className="text-ink-3">{acc.signup.mobile}</dt>
                    <dd className="text-ink" dir="ltr">{d.owner.mobile}</dd>
                    <dt className="text-ink-3">{acc.signup.userType}</dt>
                    <dd className="text-ink">{acc.userTypes[d.owner.userType as keyof typeof acc.userTypes] ?? d.owner.userType}</dd>
                  </dl>
                ) : (
                  <p className="mt-2 text-[14px] text-ink-3">{s.detail.noDonor}</p>
                )}
              </section>

              <section>
                <h3 className="text-[16px] text-ink">{s.detail.declaration}</h3>
                <Details item={d.item} />
              </section>
              <ScreeningPanel screening={d.item.screening} />

              {d.photos.length > 0 && (
                <section>
                  <h3 className="text-[16px] text-ink">{it.item.photos}</h3>
                  <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {d.photos.map((p, i) => (
                      <li key={p}>
                        <a href={`/api/photos?p=${encodeURIComponent(p)}`} target="_blank" rel="noopener" className="block overflow-hidden rounded-lg border border-line">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={`/api/photos?p=${encodeURIComponent(p)}`} alt={`${d.item.name} ${i + 1}`} className="aspect-square w-full object-cover" loading="lazy" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section>
                <h3 className="text-[16px] text-ink">{s.detail.history}</h3>
                <ol className="mt-3 space-y-3">
                  {d.events.map((e) => (
                    <li key={e.id} className="rounded-lg border border-line bg-card px-4 py-3 text-[14px]">
                      <p className="text-ink">
                        {(it.item.events[e.action as keyof typeof it.item.events] ?? e.action).replace("{to}", e.to ? (STATUS_LABEL[lang][e.to as Status] ?? e.to) : "")}
                      </p>
                      <p className="text-[12px] text-ink-3">
                        {s.detail.by[e.actorRole as keyof typeof s.detail.by] ?? e.actorRole} · {fmt(e.at, true)}
                      </p>
                      {e.note && <p className="mt-1 text-ink-2" dir="auto">{e.note}</p>}
                    </li>
                  ))}
                </ol>
              </section>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}

type PartnerOption = { id: string; organisation: string; emirates: string[]; accepts: PartnerKind; status: PartnerStatus; sample: boolean };

function Decision({ item, onSubmit }: { item: ItemDetail["item"]; onSubmit: (to: Status, reason: string, partnerId: string) => Promise<boolean> }) {
  const s = useS(adminStrings);
  const ps = useS(partnerStrings);
  const { lang } = useT();
  const status = item.status;
  const [partners, setPartners] = useState<PartnerOption[] | null>(null);
  useEffect(() => {
    if (!nextStatuses(status).includes("referred")) return;
    void api<{ partners: PartnerOption[] }>("/api/admin/partners").then((r) => setPartners(r.ok && r.data ? r.data.partners : []));
  }, [status]);
  const eligible = (partners ?? []).filter((p) => p.sample === item.sample && partnerServes(p, item));
  const options = nextStatuses(status);
  const [to, setTo] = useState<Status | "">(options[0] ?? "");
  const [reason, setReason] = useState("");
  const [partner, setPartner] = useState("");
  const [busy, setBusy] = useState(false);
  if (!options.length) return <p className="text-[14px] text-ink-3">{s.detail.noNext}</p>;
  const needReason = to !== "" && reasonRequired(status, to);
  return (
    <form
      className="space-y-4 rounded-2xl border border-line-2 bg-card p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!to) return;
        setBusy(true);
        const ok = await onSubmit(to, reason, partner);
        setBusy(false);
        if (ok) {
          setReason("");
          setPartner("");
        }
      }}
    >
      <h3 className="text-[16px] text-ink">{s.detail.decide}</h3>
      <FieldRow id="move-to" label={s.detail.moveTo}>
        <select id="move-to" className={inputCls} value={to} onChange={(e) => setTo(e.target.value as Status)}>
          {options.map((o) => (
            <option key={o} value={o}>
              {STATUS_LABEL[lang][o]}
            </option>
          ))}
        </select>
      </FieldRow>
      {to === "referred" &&
        (partners && eligible.length === 0 ? (
          <FormAlert tone="info">{ps.refer.none}</FormAlert>
        ) : (
          <FieldRow id="partner" label={ps.refer.partner}>
            <select id="partner" className={inputCls} value={partner} onChange={(e) => setPartner(e.target.value)}>
              <option value="">{ps.refer.choose}</option>
              {eligible.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.organisation}
                </option>
              ))}
            </select>
          </FieldRow>
        ))}
      <FieldRow id="reason" label={s.detail.reason} hint={needReason ? s.detail.reasonHint : undefined}>
        <textarea id="reason" className={`${inputCls} h-24 py-3`} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={800} dir="auto" />
      </FieldRow>
      <Btn type="submit" disabled={busy || (needReason && reason.trim().length < 5) || (to === "referred" && !partner)}>
        {s.detail.apply}
      </Btn>
    </form>
  );
}

function Outcomes({ outcome, onRecord }: { outcome: ItemDetail["outcome"]; onRecord: (step: Outcome, note: string) => Promise<boolean> }) {
  const s = useS(adminStrings);
  const fmt = useDate();
  const [note, setNote] = useState("");
  const received = Boolean(outcome?.receivedAt);
  return (
    <section className="space-y-3 rounded-2xl border border-line-2 bg-card p-5">
      <h3 className="text-[16px] text-ink">{s.detail.outcomes}</h3>
      <p className="text-[13px] leading-relaxed text-ink-3">{s.detail.outcomesHint}</p>
      {received && <p className="text-[14px] text-ink">{s.detail.received} · {fmt(outcome!.receivedAt!, true)}</p>}
      {outcome?.outcome && (
        <p className="text-[14px] text-ink">
          {s.detail[outcome.outcome]} · {fmt(outcome.outcomeAt!, true)}
        </p>
      )}
      {!outcome?.outcome && (
        <>
          <TextInput label={s.detail.evidence} value={note} onChange={(e) => setNote(e.target.value)} maxLength={800} />
          <div className="flex flex-wrap gap-2">
            {!received ? (
              <Btn variant="secondary" onClick={() => onRecord("received", note)}>{s.detail.received}</Btn>
            ) : (
              <>
                <Btn variant="secondary" onClick={() => onRecord("recovered", note)}>{s.detail.recovered}</Btn>
                <Btn variant="secondary" onClick={() => onRecord("disposed", note)}>{s.detail.disposed}</Btn>
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function Referrals({ detail, canEdit, onWithdraw }: { detail: ItemDetail; canEdit: boolean; onWithdraw: (reason: string) => Promise<boolean> }) {
  const ps = useS(partnerStrings);
  const fmt = useDate();
  const [reason, setReason] = useState("");
  const active = detail.referrals.find((r) => r.status === "pending" || r.status === "accepted");
  return (
    <section className="space-y-3 rounded-2xl border border-line-2 bg-card p-5">
      <h3 className="text-[16px] text-ink">{ps.refer.referrals}</h3>
      <ol className="space-y-2 text-[14px]">
        {detail.referrals.map((r) => (
          <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span className="text-ink" dir="auto">
              {r.organisation}
            </span>
            <span className="text-ink-2">
              {ps.refStatus[r.status]} · {fmt(r.updatedAt, true)}
            </span>
            {r.reason && (
              <span className="w-full text-ink-3" dir="auto">
                {r.reason}
              </span>
            )}
          </li>
        ))}
      </ol>
      {canEdit && active && (
        <form
          className="space-y-3 border-t border-line pt-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await onWithdraw(reason)) setReason("");
          }}
        >
          <TextInput label={ps.refer.withdrawReason} hint={ps.refer.withdrawHint} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
          <Btn type="submit" variant="secondary" disabled={reason.trim().length < 5}>
            {ps.refer.withdraw}
          </Btn>
        </form>
      )}
    </section>
  );
}
