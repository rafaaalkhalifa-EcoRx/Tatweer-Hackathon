"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Details } from "@/app/items/[id]/item-view";
import { placeLabel } from "@/components/emirate";
import { FieldRow, FormAlert } from "@/components/form";
import { useS, useT } from "@/components/providers";
import { useDate } from "@/components/status-chip";
import { Btn, Page, inputCls } from "@/components/ui";
import { api } from "@/lib/client/api";
import type { getReferralFor, PartnerAction } from "@/lib/server/referrals";
import { accountStrings } from "@/lib/strings/account";
import { adminStrings } from "@/lib/strings/admin";
import { partnerStrings } from "@/lib/strings/partner";

type View = NonNullable<Awaited<ReturnType<typeof getReferralFor>>>;

export function ReferralView({ id }: { id: string }) {
  const p = useS(partnerStrings);
  const a = useS(accountStrings);
  const ad = useS(adminStrings);
  const { t } = useT();
  const fmt = useDate();
  const [v, setV] = useState<View | null | undefined>(undefined);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await api<View>(`/api/partner/referrals/${encodeURIComponent(id)}`);
    setV(r.ok && r.data ? r.data : null);
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function act(to: PartnerAction, note: string) {
    setErr(null);
    setMsg(null);
    const r = await api<View>(`/api/partner/referrals/${encodeURIComponent(id)}`, { method: "PATCH", body: { to, note } });
    if (r.ok && r.data) {
      setV(r.data);
      setMsg(p.detail.saved);
      return true;
    }
    const code = r.error ?? "server_error";
    setErr(code === "partner_inactive" ? p.detail.inactive : (ad.errors[code as keyof typeof ad.errors] ?? a.errors[code as keyof typeof a.errors] ?? a.errors.server_error));
    return false;
  }

  return (
    <Page className="max-w-[900px]">
      <Link href="/partner" className="text-[15px] text-accent hover:underline">
        {p.detail.back}
      </Link>
      {v === undefined && <p className="mt-6 text-ink-2">{a.working}</p>}
      {v === null && (
        <div className="mt-6">
          <FormAlert tone="info">{p.detail.notFound}</FormAlert>
        </div>
      )}
      {v && (
        <div className="mt-6 space-y-8">
          <header>
            <p className="font-mono text-[14px] text-ink-3" dir="ltr">
              {v.item.id}
            </p>
            <h1 className="mt-1 text-[28px] leading-tight text-ink" dir="auto">
              {v.item.name}
            </h1>
            <p className="mt-2 text-[15px] text-ink-2">
              {p.refStatus[v.referral.status]} · {placeLabel(t, v.item.emirate, v.item.area)}
            </p>
          </header>
          <FormAlert tone="info">{p.detail.privacy}</FormAlert>
          {msg && <FormAlert tone="ok">{msg}</FormAlert>}
          {err && <FormAlert>{err}</FormAlert>}
          {v.partner.status !== "approved" ? <FormAlert tone="info">{p.detail.inactive}</FormAlert> : <NextStep status={v.referral.status} onAct={act} />}

          <section>
            <h2 className="text-[18px] text-ink">{p.detail.item}</h2>
            <Details item={v.item} />
          </section>

          {v.photos.length > 0 && (
            <section>
              <h2 className="text-[18px] text-ink">{p.detail.photos}</h2>
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {v.photos.map((ph, i) => (
                  <li key={ph}>
                    <a href={`/api/photos?p=${encodeURIComponent(ph)}`} target="_blank" rel="noopener" className="block overflow-hidden rounded-lg border border-line">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/api/photos?p=${encodeURIComponent(ph)}`} alt={`${v.item.name} ${i + 1}`} className="aspect-square w-full object-cover" loading="lazy" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="text-[18px] text-ink">{p.detail.history}</h2>
            <ol className="mt-3 space-y-2">
              {v.history.map((h, i) => (
                <li key={i} className="rounded-lg border border-line bg-card px-4 py-3 text-[14px]">
                  <p className="text-ink">{p.refStatus[h.status]}</p>
                  <p className="text-[12px] text-ink-3">{fmt(h.at, true)}</p>
                  {h.reason && (
                    <p className="mt-1 text-ink-2" dir="auto">
                      {h.reason}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
    </Page>
  );
}

function NextStep({ status, onAct }: { status: View["referral"]["status"]; onAct: (to: PartnerAction, note: string) => Promise<boolean> }) {
  const p = useS(partnerStrings);
  const [note, setNote] = useState("");
  const [declining, setDeclining] = useState(false);
  const [busy, setBusy] = useState(false);
  const run = async (to: PartnerAction) => {
    setBusy(true);
    if (await onAct(to, note)) {
      setNote("");
      setDeclining(false);
    }
    setBusy(false);
  };

  if (status !== "pending" && status !== "accepted" && status !== "received") return <p className="text-[15px] text-ink-2">{p.detail.finished}</p>;
  return (
    <section className="space-y-4 rounded-2xl border border-line-2 bg-card p-5">
      <h2 className="text-[18px] text-ink">{status === "received" ? p.detail.outcome : p.detail.next}</h2>
      {status === "pending" && (
        <>
          {declining && (
            <FieldRow id="decline-reason" label={p.detail.declineReason}>
              <textarea id="decline-reason" className={`${inputCls} h-20 py-3`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} dir="auto" />
            </FieldRow>
          )}
          <div className="flex flex-wrap gap-3">
            {!declining && (
              <Btn disabled={busy} onClick={() => run("accepted")}>
                {p.detail.accept}
              </Btn>
            )}
            <Btn variant="secondary" disabled={busy || (declining && note.trim().length < 5)} onClick={() => (declining ? run("declined") : setDeclining(true))}>
              {p.detail.decline}
            </Btn>
          </div>
        </>
      )}
      {status === "accepted" && (
        <>
          <FieldRow id="received-note" label={p.detail.receivedNote}>
            <textarea id="received-note" className={`${inputCls} h-20 py-3`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} dir="auto" />
          </FieldRow>
          <Btn disabled={busy} onClick={() => run("received")}>
            {p.detail.received}
          </Btn>
        </>
      )}
      {status === "received" && (
        <>
          <p className="text-[14px] leading-relaxed text-ink-3">{p.detail.outcomeHint}</p>
          <FieldRow id="outcome-note" label={p.detail.outcomeNote}>
            <textarea id="outcome-note" className={`${inputCls} h-20 py-3`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} dir="auto" />
          </FieldRow>
          <div className="flex flex-wrap gap-3">
            <Btn variant="secondary" disabled={busy || note.trim().length < 5} onClick={() => run("recovered")}>
              {p.detail.recovered}
            </Btn>
            <Btn variant="secondary" disabled={busy || note.trim().length < 5} onClick={() => run("disposed")}>
              {p.detail.disposed}
            </Btn>
          </div>
        </>
      )}
    </section>
  );
}
