"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { FormAlert, PlaceFields } from "@/components/form";
import { useS, useT } from "@/components/providers";
import { ScreeningBadge } from "@/components/screening-panel";
import { useSession } from "@/components/session";
import { Btn, Page, PageHead, linkBtn } from "@/components/ui";
import { api } from "@/lib/client/api";
import { CONSUMABLES } from "@/lib/catalog/consumables";
import { screenItem } from "@/lib/screening";
import { donateStrings } from "@/lib/strings/donate";
import { labelStrings } from "@/lib/strings/label";
import { NOTICE } from "@/lib/strings/notice";
import { DECLARATION_VERSION } from "@/lib/submission-schema";
import type { Area, Emirate } from "@/lib/types";
import { emptyConsumable, emptyMedicine, restoreDrafts, toInput, type Draft } from "./draft";
import { ItemEditor } from "./item-editor";

const STORE = "erx-donate-draft";
type Step = "items" | "review" | "done";

export function DonateFlow() {
  const s = useS(donateStrings);
  const ls = useS(labelStrings);
  const { user } = useSession();
  const [items, setItems] = useState<Draft[]>([]);
  const [editing, setEditing] = useState<{ draft: Draft; index: number | null } | null>(null);
  const [step, setStep] = useState<Step>("items");
  const [place, setPlace] = useState<{ emirate: Emirate; area: Area } | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);
  const [result, setResult] = useState<string[]>([]);
  const idem = useRef<string>("");
  const topRef = useRef<HTMLDivElement>(null);

  // Restore an unfinished submission after a refresh or a lost session.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORE);
      if (raw) {
        const saved = JSON.parse(raw) as { items: Draft[]; idem: string };
        if (Array.isArray(saved.items) && saved.items.length) {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setItems(restoreDrafts(saved.items));
          setRestored(true);
        }
        idem.current = saved.idem || "";
      }
    } catch {}
    if (!idem.current) idem.current = crypto.randomUUID();
  }, []);

  useEffect(() => {
    try {
      if (step === "done") sessionStorage.removeItem(STORE);
      else sessionStorage.setItem(STORE, JSON.stringify({ items, idem: idem.current }));
    } catch {}
  }, [items, step]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (user && !place) setPlace({ emirate: user.emirate, area: user.area });
  }, [user, place]);

  const scrollTop = () => requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));

  function saveItem(d: Draft) {
    setItems((list) => {
      if (editing?.index != null) return list.map((x, i) => (i === editing.index ? d : x));
      return [...list, d];
    });
    setEditing(null);
    setRestored(false);
    // A changed list is a new submission attempt.
    idem.current = crypto.randomUUID();
  }

  async function submit() {
    if (!accepted) return setError(s.review.mustAccept);
    if (!place || busy) return;
    const inputs = items.map((d) => toInput(d).input);
    if (inputs.some((x) => !x)) {
      setStep("items");
      return setError(s.errors.itemsInvalid);
    }
    setBusy(true);
    setError(null);
    const r = await api<{ itemIds: string[] }>("/api/submissions", {
      body: {
        items: inputs,
        idempotencyKey: idem.current,
        declarationVersion: DECLARATION_VERSION,
        accepted: true,
        emirate: place.emirate,
        area: place.area,
        photos: items.map((d) => d.photos.map((p) => p.pathname)),
      },
    });
    setBusy(false);
    if (r.ok && r.data) {
      setResult(r.data.itemIds);
      setStep("done");
      scrollTop();
      return;
    }
    setError(s.errors[(r.error ?? "server_error") as keyof typeof s.errors] ?? s.errors.server_error);
  }

  const stepIndex = step === "items" ? 0 : step === "review" ? 1 : 2;

  return (
    <Page>
      <div ref={topRef} className="scroll-mt-24" />
      <PageHead title={s.title} lead={s.lead} />
      <ol className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[15px]" aria-label={s.title}>
        {(["items", "review", "done"] as const).map((k, i) => (
          <li key={k} aria-current={i === stepIndex ? "step" : undefined} className={`flex items-center gap-2 ${i === stepIndex ? "text-ink" : i < stepIndex ? "text-accent" : "text-ink-3"}`}>
            <span className={`grid h-6 w-6 place-items-center rounded-full border text-[13px] tabular-nums ${i === stepIndex ? "border-ink" : i < stepIndex ? "border-accent bg-accent text-white" : "border-line-2"}`}>{i + 1}</span>
            {s.steps[k]}
          </li>
        ))}
      </ol>

      <div className="mt-8 max-w-3xl space-y-6">
        {restored && step === "items" && <FormAlert tone="info">{s.restored}</FormAlert>}
        {error && <FormAlert>{error}</FormAlert>}

        <AnimatePresence mode="wait" initial={false}>
          {step === "items" && (
            <motion.div key="items" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="space-y-6">
              {items.length > 0 && (
                <ul className="space-y-3" aria-label={s.count.replace("{n}", String(items.length))}>
                  {items.map((d, i) =>
                    editing?.index === i ? null : (
                      <li key={d.key}>
                        <ItemSummary d={d} onEdit={() => setEditing({ draft: d, index: i })} onRemove={() => setItems(items.filter((_, j) => j !== i))} disabled={editing !== null} />
                      </li>
                    ),
                  )}
                </ul>
              )}
              {editing ? (
                <ItemEditor key={editing.draft.key} draft={editing.draft} onSave={saveItem} onCancel={() => setEditing(null)} />
              ) : (
                <div className="rounded-2xl border border-dashed border-line-2 p-5 sm:p-6">
                  {!items.length && <p className="mb-4 text-[15px] text-ink-2">{s.empty}</p>}
                  <div className="flex flex-wrap gap-3">
                    <Btn type="button" variant={items.length ? "secondary" : "primary"} onClick={() => { setError(null); setEditing({ draft: emptyMedicine(), index: null }); }}>
                      {s.addMedicine}
                    </Btn>
                    <Btn type="button" variant="secondary" onClick={() => { setError(null); setEditing({ draft: emptyConsumable(), index: null }); }}>
                      {s.addConsumable}
                    </Btn>
                  </div>
                </div>
              )}
              {items.length > 0 && !editing && (
                <div className="flex justify-end">
                  <Btn type="button" onClick={() => { setError(null); setStep("review"); scrollTop(); }}>
                    {s.next}
                  </Btn>
                </div>
              )}
            </motion.div>
          )}

          {step === "review" && (
            <motion.div key="review" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="space-y-8">
              <ul className="space-y-3">
                {items.map((d) => (
                  <li key={d.key}>
                    <ItemSummary d={d} />
                  </li>
                ))}
              </ul>
              {place && (
                <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
                  <h2 className="text-[18px] text-ink">{s.review.place}</h2>
                  <p className="mb-5 mt-1 text-sm text-ink-3">{s.review.placeHint}</p>
                  <PlaceFields emirate={place.emirate} area={place.area} labels={{ emirate: s.review.emirate, area: s.review.area }} onChange={(emirate, area) => setPlace({ emirate, area })} />
                </section>
              )}
              <NoticeBox accepted={accepted} onAccept={(v) => { setAccepted(v); if (v) setError(null); }} />
              <div className="flex flex-wrap justify-between gap-3">
                <Btn type="button" variant="secondary" onClick={() => { setStep("items"); setError(null); }}>
                  {s.back}
                </Btn>
                <Btn type="button" onClick={submit} disabled={busy || !accepted} aria-busy={busy}>
                  {busy ? s.working : s.review.submit.replace("{n}", String(items.length))}
                </Btn>
              </div>
            </motion.div>
          )}

          {step === "done" && (
            <motion.div key="done" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-accent/30 bg-accent-soft p-6 sm:p-8">
              <h2 className="text-[22px] text-ink">{s.done.title}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{s.done.lead}</p>
              <ul className="mt-5 space-y-2">
                {result.map((id, i) => (
                  <li key={id} className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-line bg-card px-4 py-3">
                    <span className="text-[15px] text-ink">{items[i]?.name}</span>
                    <span className="flex items-center gap-4">
                      <Link href={`/items/${id}/label`} className="text-[14px] text-ink-2 underline-offset-4 hover:text-ink hover:underline">
                        {ls.print}
                      </Link>
                      <Link href={`/items/${id}`} className="font-mono text-[14px] text-accent underline underline-offset-4" dir="ltr">
                        {id}
                      </Link>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/account" className={linkBtn.primary}>
                  {s.done.view}
                </Link>
                <button
                  type="button"
                  className={linkBtn.secondary}
                  onClick={() => {
                    setItems([]);
                    setResult([]);
                    setAccepted(false);
                    idem.current = crypto.randomUUID();
                    setStep("items");
                  }}
                >
                  {s.done.more}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Page>
  );
}

function ItemSummary({ d, onEdit, onRemove, disabled }: { d: Draft; onEdit?: () => void; onRemove?: () => void; disabled?: boolean }) {
  const s = useS(donateStrings);
  const { t, lang } = useT();
  const { input } = toInput(d);
  const screening = input ? screenItem(input) : null;
  const cat = d.kind === "consumable" ? CONSUMABLES.find((c) => c.key === d.category) : null;
  const detail =
    d.kind === "medicine"
      ? [d.strength, d.form ? t.opts.form[d.form] : "", `${d.quantity} × ${lang === "ar" ? "علبة" : "box"}`].filter(Boolean).join(" · ")
      : [cat ? (lang === "ar" ? cat.ar : cat.en) : "", `${d.quantity} ${s.cons.units[d.unit]}`].filter(Boolean).join(" · ");
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-card px-4 py-4 sm:px-5">
      <div className="min-w-0">
        <p className="text-[13px] text-ink-3">{s.kinds[d.kind]}</p>
        <p className="truncate text-[16px] text-ink" dir="auto">
          {d.name}
        </p>
        <p className="mt-0.5 text-[14px] text-ink-2">{detail}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {screening && <ScreeningBadge result={screening.result} />}
        {d.photos.length > 0 && <span className="text-[13px] text-ink-3">{s.photoCount.replace("{n}", String(d.photos.length))}</span>}
        {onEdit && (
          <Btn type="button" variant="quiet" onClick={onEdit} disabled={disabled} className="h-9 px-3">
            {s.edit}
          </Btn>
        )}
        {onRemove && (
          <Btn type="button" variant="quiet" onClick={onRemove} disabled={disabled} className="h-9 px-3 text-dispose">
            {s.remove}
          </Btn>
        )}
      </div>
    </div>
  );
}

function NoticeBox({ accepted, onAccept }: { accepted: boolean; onAccept: (v: boolean) => void }) {
  const n = useS(NOTICE);
  return (
    <section aria-labelledby="notice-title" className="rounded-2xl border border-line-2 bg-raised p-5 sm:p-6">
      <h2 id="notice-title" className="text-[18px] text-ink">
        {n.title}
      </h2>
      <div className="mt-3 max-h-64 space-y-3 overflow-y-auto pe-2 text-[14px] leading-relaxed text-ink-2" tabIndex={0}>
        {n.paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <p>{n.contact}</p>
      </div>
      <label className="mt-5 flex cursor-pointer items-start gap-3 text-[15px] text-ink">
        <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-accent)]" checked={accepted} onChange={(e) => onAccept(e.target.checked)} />
        <span>{n.consent}</span>
      </label>
    </section>
  );
}
