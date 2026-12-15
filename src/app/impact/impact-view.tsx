"use client";
import { useEffect, useMemo, useState } from "react";
import { useT } from "@/components/providers";
import { Page, PageHead } from "@/components/ui";
import { motion } from "motion/react";
import { CountUp, stagger } from "@/components/motion";
import { LineChart, Ranked, StackBar } from "@/components/charts";
import { pathTone } from "@/components/pathway";
import { listRecords } from "@/lib/repo";
import { computeStats } from "@/lib/rules";
import { AREAS, CATEGORIES, EMIRATES, FORMS, PATHWAYS, type MedicineRecord } from "@/lib/types";
import { EmiratePicker } from "@/components/emirate";


function Panel({ title, aside, children, className = "" }: { title: string; aside?: string; children: React.ReactNode; className?: string }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={`rounded-2xl border border-line bg-card p-6 ${className}`}
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-[15px] text-ink">{title}</h2>
        {aside && <span className="text-[13px] text-ink-3">{aside}</span>}
      </div>
      <div className="mt-6">{children}</div>
    </motion.section>
  );
}

export function ImpactView() {
  const { t, emirate } = useT();
  const [all, setAll] = useState<MedicineRecord[] | null>(null);
  const [withSample, setWithSample] = useState(true);

  useEffect(() => {
    const load = () => listRecords().then(setAll).catch(() => setAll([]));
    load();
    window.addEventListener("erx:changed", load);
    return () => window.removeEventListener("erx:changed", load);
  }, []);

  const records = useMemo(() => (all ?? []).filter((r) => (withSample || !r.sample) && (emirate === "all" || r.emirate === emirate)), [all, withSample, emirate]);
  const s = useMemo(() => computeStats(records), [records]);
  const sorted = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]);

  const kpis: [string, number, string][] = [
    [t.impact.k1, s.total, t.impact.k1q],
    [t.impact.k2, s.quantity, t.impact.k2q],
    [t.impact.k3, s.byPathway.assessment.records, t.impact.k3q],
    [t.impact.k4, s.byPathway.disposal.records, t.impact.k4q],
  ];

  return (
    <Page>
      <PageHead title={emirate === "all" ? t.impact.title : `${t.impact.title}: ${t.opts.emirate[emirate]}`} lead={t.impact.lead}>
        <div className="flex flex-wrap items-center gap-4">
        <EmiratePicker />
        <label className="inline-flex cursor-pointer items-center gap-3 text-[15px] text-ink-2">
          {t.impact.include}
          <button
            role="switch"
            aria-checked={withSample}
            onClick={() => setWithSample((v) => !v)}
            className={`relative h-6 w-10 rounded-full transition-colors duration-150 ${withSample ? "bg-accent" : "bg-sunk"}`}
          >
            <span className={`absolute top-1 h-4 w-4 rounded-full bg-card shadow-sm transition-[inset-inline-start] duration-150 ${withSample ? "start-5" : "start-1"}`} />
          </button>
        </label>
        </div>
      </PageHead>

      <motion.dl variants={stagger.parent} initial="hidden" animate="show" className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map(([l, n, q]) => (
          <motion.div variants={stagger.child} key={l} className="rounded-2xl border border-line bg-card p-6">
            <dt className="text-[15px] text-ink-2">{l}</dt>
            <dd className="tnum mt-3 text-[32px] font-medium leading-none text-ink">{all ? <CountUp value={n} /> : "—"}</dd>
            <dd className="mt-2 text-[13px] text-ink-3">{q}</dd>
          </motion.div>
        ))}
      </motion.dl>

      {all && s.total === 0 ? (
        <p className="mt-10 text-[17px] text-ink-2">{t.impact.empty}</p>
      ) : (
        <>
          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Panel title={t.impact.trend} aside={t.impact.trendRange}>
              <LineChart data={s.trend} height={300} locale={t.locale} label={t.impact.trend} />
            </Panel>
            <Panel title={t.impact.pathways} aside={`${Math.round((s.reviewed / Math.max(1, s.total)) * 100)}% ${t.impact.reviewed}`}>
              <StackBar parts={PATHWAYS.map((p) => ({ key: p, value: s.byPathway[p].records, color: pathTone[p].hex }))} />
              <ul className="mt-6 divide-y divide-line">
                {PATHWAYS.map((p) => (
                  <li key={p} className="flex items-center justify-between gap-3 py-3">
                    <span className="flex items-center gap-2 text-[15px] text-ink-2">
                      <span className="h-2 w-2 rounded-full" style={{ background: pathTone[p].hex }} aria-hidden />
                      {t.paths[`${p}Short` as const]}
                    </span>
                    <span className="tnum flex gap-3 font-mono text-[13px]">
                      <span className="text-ink">{s.byPathway[p].records}</span>
                      <span className="w-9 text-end text-ink-3" dir="ltr">
                        {Math.round((s.byPathway[p].records / Math.max(1, s.total)) * 100)}%
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <Panel title={t.impact.category}>
              <Ranked rows={sorted(s.byCategory).slice(0, 6).map(([k, v]) => ({ label: t.opts.category[k as (typeof CATEGORIES)[number]], value: v }))} />
            </Panel>
            {emirate === "all" ? (
              <Panel title={t.impact.emirates}>
                <Ranked rows={sorted(s.byEmirate).slice(0, 7).map(([k, v]) => ({ label: t.opts.emirate[k as (typeof EMIRATES)[number]], value: v }))} />
              </Panel>
            ) : (
              <Panel title={t.impact.area}>
                <Ranked rows={sorted(s.byArea).slice(0, 7).map(([k, v]) => ({ label: t.opts.area[k as (typeof AREAS)[number]], value: v }))} />
              </Panel>
            )}
            <Panel title={t.impact.condition}>
              <Ranked rows={(["unused", "expired", "damaged"] as const).map((c) => ({ label: t.opts.condition[c], value: s.byCondition[c] ?? 0 }))} />
              <h3 className="mt-8 text-[15px] text-ink">{t.impact.form}</h3>
              <div className="mt-4">
                <Ranked rows={sorted(s.byForm).slice(0, 3).map(([k, v]) => ({ label: t.opts.form[k as (typeof FORMS)[number]], value: v }))} />
              </div>
            </Panel>
          </div>
        </>
      )}

      <section className="mt-16">
        <h2 className="text-[22px] font-medium text-ink">{t.impact.envTitle}</h2>
        <p className="mt-1 text-[15px] text-ink-2">{t.impact.envLead}</p>
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {t.impact.envItems.map((it) => (
            <li key={it} className="flex items-center justify-between gap-4 py-4">
              <span className="text-[15px] text-ink">{it}</span>
              <span className="text-[15px] text-ink-3">{t.impact.pending}</span>
            </li>
          ))}
        </ul>
      </section>
    </Page>
  );
}
