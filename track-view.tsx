"use client";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { useT } from "@/components/providers";
import { Btn, inputCls, Page, PageHead } from "@/components/ui";
import { DispensingLabel } from "@/components/label";
import { PathBadge, pathTone } from "@/components/pathway";
import { getRecord } from "@/lib/repo";
import { placeLabel } from "@/components/emirate";
import { daysUntil } from "@/lib/rules";
import type { MedicineRecord, Pathway, RecordEvent } from "@/lib/types";

function SearchBox({ initial = "" }: { initial?: string }) {
  const { t } = useT();
  const router = useRouter();
  const [v, setV] = useState(initial);
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const id = v.trim().toUpperCase();
        if (id) router.push(`/track/${encodeURIComponent(id)}`);
      }}
      className="flex w-full max-w-md gap-2"
    >
      <label htmlFor="rid" className="sr-only">
        {t.track.title}
      </label>
      <input id="rid" dir="ltr" value={v} onChange={(e) => setV(e.target.value)} placeholder={t.track.ph} className={`${inputCls} font-mono uppercase`} />
      <Btn type="submit">{t.track.go}</Btn>
    </form>
  );
}

export function TrackSearch() {
  const { t } = useT();
  return (
    <Page>
      <PageHead title={t.track.title} lead={t.track.lead} />
      <div className="mt-8">
        <SearchBox />
      </div>
    </Page>
  );
}

export function TrackRecord({ id }: { id: string }) {
  const { t } = useT();
  const [state, setState] = useState<{ record: MedicineRecord; events: RecordEvent[] } | null | "loading">("loading");

  useEffect(() => {
    let on = true;
    getRecord(id)
      .then((r) => on && setState(r))
      .catch(() => on && setState(null));
    return () => {
      on = false;
    };
  }, [id]);

  const dt = (s: string) => new Date(s).toLocaleString(t.locale, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <Page>
      <PageHead title={t.track.title}>
        <SearchBox initial={id} />
      </PageHead>
      {state === "loading" ? (
        <div className="mt-12 h-80 rounded-xl bg-raised" aria-busy="true" />
      ) : state === null ? (
        <p className="mt-12 text-[17px] text-ink-2">{t.track.notFound}</p>
      ) : (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16">
          <div>
            <DispensingLabel
              print={0.1}
              qrUrl={typeof window !== "undefined" ? window.location.href : undefined}
              d={{
                id: state.record.id,
                name: state.record.name,
                category: t.opts.category[state.record.category],
                form: t.opts.form[state.record.form],
                qty: String(state.record.quantity),
                expiry: state.record.expiry,
                expiryTone: daysUntil(state.record.expiry) <= 0 ? "past" : daysUntil(state.record.expiry) < 90 ? "soon" : "ok",
                condition: `${t.opts.condition[state.record.condition]}, ${t.opts.packaging[state.record.packaging].toLowerCase()}`,
                area: placeLabel(t, state.record.emirate, state.record.area),
                pathway: state.record.pathway,
              }}
            />
            {state.record.sample && <p className="mt-3 text-sm text-ink-3">{t.track.sample}</p>}
          </div>
          <div>
            <h2 className="text-[19px] font-medium text-ink">{t.track.timeline}</h2>
            <ol className="mt-6">
              {state.events.map((e, i) => {
                const to = (e.to ?? "assessment") as Pathway;
                const last = i === state.events.length - 1;
                return (
                  <motion.li
                    key={e.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.25 + i * 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="relative grid grid-cols-[20px_1fr] gap-4 pb-8 last:pb-0"
                  >
                    {!last && <span className="absolute start-[9px] top-5 h-full w-px bg-line-2" aria-hidden />}
                    <span className="relative mt-1 h-[11px] w-[11px] translate-x-[4px] rounded-full ring-4 ring-page rtl:-translate-x-[4px]" style={{ background: pathTone[to].hex }} aria-hidden />
                    <div>
                      <p className="text-[15px] text-ink">{e.action === "registered" ? t.track.registered : e.action === "pathway_changed" ? t.track.changed : t.track.noted}</p>
                      <p className="tnum text-sm text-ink-3">{dt(e.at)}</p>
                      <div className="mt-2">
                        <PathBadge p={to} short={false} />
                      </div>
                      {e.note && <p className="mt-2 text-[15px] text-ink-2">{e.note}</p>}
                    </div>
                  </motion.li>
                );
              })}
            </ol>
            <p className="mt-10 border-t border-line pt-4 text-sm text-ink-3">{t.paths.note}</p>
          </div>
        </motion.div>
      )}
    </Page>
  );
}
