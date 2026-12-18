"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FieldRow, FormAlert } from "@/components/form";
import { useS, useT } from "@/components/providers";
import { ScreeningPanel } from "@/components/screening-panel";
import { StatusChip, useDate } from "@/components/status-chip";
import { Btn, Page, inputCls } from "@/components/ui";
import { api } from "@/lib/client/api";
import { CONSUMABLES } from "@/lib/catalog/consumables";
import type { Item, Status } from "@/lib/domain";
import type { ItemDetail } from "@/lib/server/items";
import { donateStrings } from "@/lib/strings/donate";
import { itemStrings } from "@/lib/strings/items";
import { labelStrings } from "@/lib/strings/label";
import { ELIGIBLE_MEANING, STATUS_LABEL } from "@/lib/strings/status";
import { placeLabel } from "@/components/emirate";

export function ItemView({ detail, isOwner }: { detail: ItemDetail; isOwner: boolean }) {
  const s = useS(itemStrings);
  const ls = useS(labelStrings);
  const { lang } = useT();
  const fmt = useDate();
  const { item, events, photos } = detail;
  const [replied, setReplied] = useState(false);
  return (
    <Page>
      <Link href="/account" className="text-[15px] text-ink-2 hover:text-ink">
        <span aria-hidden>{lang === "ar" ? "→" : "←"}</span> {s.item.back}
      </Link>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[14px] text-ink-3" dir="ltr">
            {item.id}
          </p>
          <h1 className="mt-1 text-[28px] font-medium leading-tight text-ink sm:text-[34px]" dir="auto">
            {item.name}
          </h1>
          {(item.sample || !item.userId) && <p className="mt-1 text-[14px] text-ink-3">{item.sample ? s.item.demo : s.item.legacy}</p>}
          {isOwner && (
            <Link href={`/items/${item.id}/label`} className="mt-2 inline-block text-[14px] text-accent underline-offset-2 hover:underline">
              {ls.open}
            </Link>
          )}
        </div>
        <StatusChip status={item.status} />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-8">
          <StatusCard item={item} />
          {isOwner && (item.status === "info_required" || replied) && <ReplyForm id={item.id} onSent={() => setReplied(true)} />}
          <section aria-labelledby="details">
            <h2 id="details" className="text-[18px] text-ink">
              {s.item.details}
            </h2>
            <Details item={item} />
          </section>
          <ScreeningPanel screening={item.screening} />
        </div>
        <div className="space-y-8">
          <section aria-labelledby="photos">
            <h2 id="photos" className="text-[18px] text-ink">
              {s.item.photos}
            </h2>
            {photos.length ? (
              <ul className="mt-3 grid grid-cols-2 gap-3">
                {photos.map((p, i) => (
                  <li key={p}>
                    <a href={`/api/photos?p=${encodeURIComponent(p)}`} target="_blank" rel="noopener" className="block overflow-hidden rounded-xl border border-line">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/api/photos?p=${encodeURIComponent(p)}`} alt={`${item.name} ${i + 1}`} className="aspect-square w-full object-cover" loading="lazy" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[15px] text-ink-3">{s.item.noPhotos}</p>
            )}
          </section>
          <section aria-labelledby="timeline">
            <h2 id="timeline" className="text-[18px] text-ink">
              {s.item.timeline}
            </h2>
            <ol className="mt-4 space-y-0 border-s border-line-2 ps-5">
              {events.map((e) => (
                <li key={e.id} className="relative pb-5 last:pb-0">
                  <span className="absolute -start-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-page bg-ink-3" aria-hidden />
                  <p className="text-[15px] text-ink">
                    {(s.item.events[e.action as keyof typeof s.item.events] ?? e.action).replace("{to}", e.to ? (STATUS_LABEL[lang][e.to as Status] ?? e.to) : "")}
                  </p>
                  <p className="text-[13px] text-ink-3">{fmt(e.at, true)}</p>
                  {e.note && e.action !== "submitted" && (
                    <p className="mt-1 text-[14px] leading-relaxed text-ink-2" dir="auto">
                      {e.note}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </Page>
  );
}

function StatusCard({ item }: { item: Item }) {
  const s = useS(itemStrings);
  const { lang } = useT();
  const eligible = item.status === "eligible_referral" || item.status === "referred";
  return (
    <section className="rounded-2xl border border-line bg-card p-5 sm:p-6" aria-labelledby="status-h">
      <p id="status-h" className="text-[13px] text-ink-3">
        {s.item.status}
      </p>
      <p className="mt-1 text-[20px] text-ink">{STATUS_LABEL[lang][item.status]}</p>
      {item.decisionReason && item.status !== "submitted" && (
        <div className="mt-4">
          <p className="text-[13px] text-ink-3">{s.item.decision}</p>
          <p className="mt-1 text-[15px] leading-relaxed text-ink" dir="auto">
            {item.decisionReason}
          </p>
        </div>
      )}
      {item.status === "referred" && item.referredTo && (
        <p className="mt-3 text-[15px] text-ink-2">
          {s.item.referredTo}: <span className="text-ink">{item.referredTo}</span>
        </p>
      )}
      {eligible && <p className="mt-4 border-t border-line pt-4 text-[14px] leading-relaxed text-ink-2">{ELIGIBLE_MEANING[lang]}</p>}
    </section>
  );
}

export function Details({ item }: { item: Omit<Item, "userId" | "submissionId" | "decisionReason" | "flagged" | "referredTo"> }) {
  const s = useS(itemStrings);
  const d = useS(donateStrings);
  const { t, lang } = useT();
  const fmt = useDate();
  const yn = (v: boolean | null) => (v === null ? s.item.unsure : v ? s.item.yes : s.item.no);
  const cat = item.category ? CONSUMABLES.find((c) => c.key === item.category) : null;
  const rows: [string, string][] =
    item.kind === "medicine"
      ? [
          [s.item.fields.kind, d.kinds.medicine],
          ...(item.strength ? ([[s.item.fields.strength, item.strength]] as [string, string][]) : []),
          [s.item.fields.form, item.form ? t.opts.form[item.form] : s.item.none],
          [s.item.fields.quantity, s.item.boxes.replace("{n}", String(item.quantity))],
          ...(item.unitsPerBox ? ([[s.item.fields.unitsPerBox, String(item.unitsPerBox)]] as [string, string][]) : []),
          [s.item.fields.expiry, item.expiry ? fmt(item.expiry + "T12:00:00Z") : s.item.none],
          ...(item.batch ? ([[s.item.fields.batch, item.batch]] as [string, string][]) : []),
          [s.item.fields.packaging, item.packaging in d.med.packOptions ? d.med.packOptions[item.packaging as keyof typeof d.med.packOptions] : s.item.none],
          ...(item.refrigeration !== null ? ([[s.item.fields.storage, yn(item.storageOk)]] as [string, string][]) : []),
          ...(item.refrigeration !== null ? ([[s.item.fields.refrigeration, yn(item.refrigeration)]] as [string, string][]) : []),
          ...(item.controlled ? ([[s.item.fields.controlled, d.med.controlledOptions[item.controlled]]] as [string, string][]) : []),
        ]
      : [
          [s.item.fields.kind, d.kinds.consumable],
          [s.item.fields.category, cat ? (lang === "ar" ? cat.ar : cat.en) : s.item.none],
          [s.item.fields.quantity, `${item.quantity} ${d.cons.units[item.unit]}`],
          [s.item.fields.expiry, item.expiry ? fmt(item.expiry + "T12:00:00Z") : d.cons.noExpiry],
          [s.item.fields.packaging, item.packaging in d.cons.packOptions ? d.cons.packOptions[item.packaging as keyof typeof d.cons.packOptions] : s.item.none],
          ...(item.storageNotes ? ([[s.item.fields.storageNotes, item.storageNotes]] as [string, string][]) : []),
        ];
  rows.push([s.item.fields.place, placeLabel(t, item.emirate, item.area)], [s.item.fields.submitted, fmt(item.createdAt)]);
  return (
    <dl className="mt-3 divide-y divide-line rounded-2xl border border-line bg-card">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 px-5 py-3">
          <dt className="text-[14px] text-ink-3">{k}</dt>
          <dd className="text-[15px] text-ink" dir="auto">
            {v}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ReplyForm({ id, onSent }: { id: string; onSent: () => void }) {
  const s = useS(itemStrings);
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (note.trim().length < 2) return setMsg({ tone: "error", text: s.errors.validation });
    setBusy(true);
    const r = await api(`/api/items/${id}`, { body: { note } });
    setBusy(false);
    if (r.ok) {
      setMsg({ tone: "ok", text: s.item.reply.sent });
      onSent();
      router.refresh();
    } else setMsg({ tone: "error", text: s.errors[(r.error ?? "server_error") as keyof typeof s.errors] ?? s.errors.server_error });
  }
  if (msg?.tone === "ok") return <FormAlert tone="ok">{msg.text}</FormAlert>;
  return (
    <form onSubmit={send} className="space-y-4 rounded-2xl border border-assess/40 bg-assess-soft p-5 sm:p-6">
      <h2 className="text-[18px] text-ink">{s.item.reply.title}</h2>
      {msg && <FormAlert tone={msg.tone}>{msg.text}</FormAlert>}
      <FieldRow id="reply" label={s.item.reply.label} hint={s.item.reply.hint}>
        <textarea id="reply" className={`${inputCls} h-28 py-3`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={600} dir="auto" />
      </FieldRow>
      <Btn type="submit" disabled={busy}>
        {s.item.reply.send}
      </Btn>
    </form>
  );
}
