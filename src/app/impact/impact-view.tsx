"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { MultiLine, Ranked, SERIES, StackBar, StageBars } from "@/components/charts";
import { EmiratePicker } from "@/components/emirate";
import { FormAlert } from "@/components/form";
import { CountUp } from "@/components/motion";
import { useS, useT } from "@/components/providers";
import { Btn, Page, PageHead } from "@/components/ui";
import { api } from "@/lib/client/api";
import { CONSUMABLES } from "@/lib/catalog/consumables";
import type { ImpactStats } from "@/lib/impact";
import { EMIRATES, type Emirate } from "@/lib/types";
import { impactStrings } from "@/lib/strings/impact";

function Panel({ title, aside, children, className = "" }: { title: string; aside?: string; children: React.ReactNode; className?: string }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.45 }}
      className={`rounded-2xl border border-line bg-card p-6 ${className}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-[16px] text-ink">{title}</h2>
        {aside && <span className="text-[13px] text-ink-3">{aside}</span>}
      </div>
      <div className="mt-5">{children}</div>
    </motion.section>
  );
}

export const emirateSlug = (e: Emirate) => e.replace(/_/g, "-");

/** The public dashboard. With a community emirate it becomes that emirate's own page. */
export function ImpactView({ community }: { community?: Emirate } = {}) {
  const s = useS(impactStrings);
  const { t, lang, emirate: picked } = useT();
  const emirate = community ?? picked;
  const [demo, setDemo] = useState(false);
  const [data, setData] = useState<ImpactStats | null>(null);
  const [failed, setFailed] = useState(false);
  const [table, setTable] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    const qs = new URLSearchParams({ ...(demo ? { demo: "1" } : {}), ...(emirate !== "all" ? { emirate } : {}) });
    const r = await api<ImpactStats>(`/api/impact${qs.size ? `?${qs}` : ""}`);
    if (r.ok && r.data) setData(r.data);
    else setFailed(true);
  }, [demo, emirate]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const fmtTime = (iso: string) => new Intl.DateTimeFormat(t.locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dubai" }).format(new Date(iso));

  return (
    <Page>
      <PageHead title={community ? s.community.title.replace("{emirate}", t.opts.emirate[community]) : s.title} lead={community ? s.community.lead : s.tagline}>
        {!community && <EmiratePicker />}
      </PageHead>
      <nav aria-label={s.community.nav} className="mt-6 flex flex-wrap items-center gap-x-1 gap-y-2 text-[14px]">
        <span className="me-2 text-ink-3">{s.community.nav}</span>
        <Link href="/impact" aria-current={!community ? "page" : undefined} className={`rounded-full px-3 py-1.5 transition-colors duration-150 ${!community ? "bg-ink text-page" : "text-ink-2 hover:bg-raised hover:text-ink"}`}>
          {s.community.all}
        </Link>
        {EMIRATES.map((e) => (
          <Link key={e} href={`/impact/${emirateSlug(e)}`} aria-current={community === e ? "page" : undefined} className={`rounded-full px-3 py-1.5 transition-colors duration-150 ${community === e ? "bg-ink text-page" : "text-ink-2 hover:bg-raised hover:text-ink"}`}>
            {t.opts.emirate[e]}
          </Link>
        ))}
      </nav>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-raised/60 px-4 py-3">
        <label className="flex cursor-pointer items-center gap-3 text-[15px] text-ink">
          <input type="checkbox" className="h-5 w-5 accent-[var(--color-accent)]" checked={demo} onChange={(e) => setDemo(e.target.checked)} />
          {s.demoToggle}
        </label>
        <p className="text-[14px] text-ink-2" aria-live="polite">
          {data ? (demo ? s.demoOn : s.demoOff.replace("{n}", String(data.demoItems))) : ""}
        </p>
      </div>

      {failed && (
        <div className="mt-6 space-y-3">
          <FormAlert>{s.failed}</FormAlert>
          <Btn variant="secondary" onClick={load}>{s.retry}</Btn>
        </div>
      )}
      {!data && !failed && <p className="mt-8 text-ink-2">{s.loading}</p>}

      {data && (
        <div className={`mt-8 space-y-6 ${demo ? "[&_.tnum]:text-ink-2" : ""}`}>
          {data.totals.items === 0 && <FormAlert tone="info">{s.empty}</FormAlert>}
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[20px] bg-line ring-1 ring-line lg:grid-cols-5">
            {(
              [
                ["medicineItems", data.totals.medicineItems],
                ["consumableItems", data.totals.consumableItems],
                ["boxesAndPacks", data.totals.boxesAndPacks],
                ["awaiting", data.awaitingAssessment],
                ["eligible", data.statuses.eligible_referral],
                ["referred", data.funnel.referred],
                ["accepted", data.funnel.accepted],
                ["received", data.funnel.received],
                ["recovered", data.funnel.recovered],
                ["disposed", data.funnel.disposed],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="bg-card p-5 sm:p-6">
                <dt className="text-[14px] leading-snug text-ink-2">{s.cards[k]}</dt>
                <dd className="tnum mt-3 text-[30px] font-medium text-ink">
                  <CountUp value={v} />
                </dd>
                {(k === "recovered" || k === "received") && <dd className="mt-1 text-[12px] text-ink-3">{s.cardNotes[k]}</dd>}
              </div>
            ))}
          </dl>

          <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
            <Panel title={s.monthly.title} aside={s.monthly.lead}>
              <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-2">
                {(["registered", "referred", "outcomes"] as const).map((k, i) => (
                  <span key={k} className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: SERIES[i] }} aria-hidden />
                    {s.monthly[k]}
                  </span>
                ))}
              </div>
              <MultiLine
                months={data.monthly.map((m) => m.month)}
                locale={t.locale}
                label={s.monthly.title}
                series={(["registered", "referred", "outcomes"] as const).map((k, i) => ({ name: s.monthly[k], color: SERIES[i], values: data.monthly.map((m) => m[k]) }))}
              />
              <button className="mt-3 text-[13px] text-accent hover:underline" onClick={() => setTable((v) => !v)} aria-expanded={table}>
                {table ? s.monthly.hide : s.monthly.table}
              </button>
              {table && (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-[13px]">
                    <thead className="text-ink-3">
                      <tr>
                        <th scope="col" className="py-1 text-start font-normal">{s.monthly.month}</th>
                        <th scope="col" className="py-1 text-end font-normal">{s.monthly.registered}</th>
                        <th scope="col" className="py-1 text-end font-normal">{s.monthly.referred}</th>
                        <th scope="col" className="py-1 text-end font-normal">{s.monthly.outcomes}</th>
                      </tr>
                    </thead>
                    <tbody className="tnum font-mono text-ink">
                      {data.monthly.map((m) => (
                        <tr key={m.month} className="border-t border-line">
                          <td className="py-1">{m.month}</td>
                          <td className="py-1 text-end">{m.registered}</td>
                          <td className="py-1 text-end">{m.referred}</td>
                          <td className="py-1 text-end">{m.outcomes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
            <Panel title={s.funnel.title}>
              <p className="-mt-2 mb-5 text-[13px] leading-relaxed text-ink-3">{s.funnel.lead}</p>
              <StageBars rows={(["registered", "screened", "referred", "accepted", "received", "recovered", "disposed"] as const).map((k) => ({ label: s.funnel[k], value: data.funnel[k] }))} />
            </Panel>
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-3">
            <Panel title={s.split.title}>
              <StackBar parts={[{ key: "m", value: data.totals.medicineItems, color: SERIES[0] }, { key: "c", value: data.totals.consumableItems, color: SERIES[2] }]} />
              <ul className="mt-4 space-y-2 text-[14px]">
                {([["medicine", data.totals.medicineItems, SERIES[0]], ["consumable", data.totals.consumableItems, SERIES[2]]] as const).map(([k, v, c]) => (
                  <li key={k} className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-ink-2">
                      <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: c }} aria-hidden />
                      {s.split[k]}
                    </span>
                    <span className="tnum font-mono text-ink">{v}</span>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title={s.categories.title}>
              <Ranked rows={Object.entries(data.byMedicineCategory).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => ({ label: t.opts.category[k as keyof typeof t.opts.category] ?? k, value: v }))} />
            </Panel>
            <Panel title={s.consumables.title}>
              <Ranked rows={Object.entries(data.byConsumable).sort((a, b) => b[1] - a[1]).map(([k, v]) => {
                const c = CONSUMABLES.find((x) => x.key === k);
                return { label: c ? (lang === "ar" ? c.ar : c.en) : k, value: v };
              })} />
            </Panel>
          </div>

          <Panel title={s.emirates.title}>
            <ul className="grid gap-x-10 gap-y-3 sm:grid-cols-2">
              {data.byEmirate.slice().sort((a, b) => b.items - a.items).map((e) => (
                <li key={e.emirate}>
                  <div className="flex items-baseline justify-between gap-3 text-[15px]">
                    <span className="text-ink-2">
                      {t.opts.emirate[e.emirate]}
                      {e.emirate === "abu_dhabi" && <span className="ms-2 rounded bg-accent-soft px-1.5 py-0.5 text-[12px] text-ink">{s.emirates.pilot}</span>}
                    </span>
                    <span className="tnum font-mono text-[13px] text-ink">{e.items}</span>
                  </div>
                  {e.emirate === "abu_dhabi" && e.dhafra > 0 && <p className="text-[12px] text-ink-3">{s.emirates.ofWhich.replace("{n}", String(e.dhafra))}</p>}
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title={s.env.title}>
            <p className="-mt-2 mb-5 max-w-3xl text-[14px] leading-relaxed text-ink-2">{s.env.lead}</p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {data.environmental.map((e) =>
                e.state === "not_yet_verified" ? (
                  <li key={e.key} className="rounded-xl border border-dashed border-line-2 p-4">
                    <p className="text-[15px] text-ink">{s.env.items[e.key].name}</p>
                    <p className="mt-2 inline-flex rounded-full border border-line-2 bg-raised px-2.5 py-0.5 text-[13px] text-ink-2">{s.env.state}</p>
                    <p className="mt-2 text-[13px] leading-relaxed text-ink-3">{s.env.items[e.key].why}</p>
                  </li>
                ) : (
                  <li key={e.key} className={`rounded-xl border p-4 ${e.state === "demonstration_method" ? "border-dashed border-assess/50" : "border-line-2 bg-card"}`}>
                    <p className="text-[15px] text-ink">{s.env.items[e.key].name}</p>
                    <p className="tnum mt-2 text-[28px] text-ink">
                      {new Intl.NumberFormat(t.locale, { maximumFractionDigits: (e.value ?? 0) < 10 ? 2 : 0 }).format(e.value ?? 0)} <span className="text-[16px] text-ink-2">{e.unit}</span>
                    </p>
                    {e.state === "demonstration_method" && <p className="mt-1 inline-flex rounded-full bg-assess-soft px-2.5 py-0.5 text-[13px] text-assess">{s.env.demoMethod}</p>}
                    {(e.value ?? 0) > 0 && (
                      <p className="tnum mt-2 text-[13px] text-ink-2">
                        {s.env.split
                          .replace("{med}", new Intl.NumberFormat(t.locale, { maximumFractionDigits: 2 }).format(e.byKind.medicine))
                          .replace("{cons}", new Intl.NumberFormat(t.locale, { maximumFractionDigits: 2 }).format(e.byKind.consumable))
                          .replaceAll("{unit}", e.unit ?? "")}
                        {" · "}
                        {Object.entries(e.byEmirate)
                          .sort((a, b) => b[1] - a[1])
                          .slice(0, 3)
                          .map(([em, v]) => `${t.opts.emirate[em as Emirate]} ${new Intl.NumberFormat(t.locale, { maximumFractionDigits: 2 }).format(v)}`)
                          .join(lang === "ar" ? "، " : ", ")}
                      </p>
                    )}
                    <p className="mt-2 text-[13px] leading-relaxed text-ink-2">{s.env.coverage.replace("{covered}", String(e.coveredItems)).replace("{confirmed}", String(e.confirmedItems))}</p>
                    {e.method && (
                      <p className="mt-1 text-[13px] leading-relaxed text-ink-3">
                        {s.env.methodLabel} <span dir="auto">{e.method.title}</span> ·{" "}
                        {e.method.sourceUrl ? (
                          <a href={e.method.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink" dir="auto">
                            {e.method.source}
                          </a>
                        ) : (
                          <span dir="auto">{e.method.source}</span>
                        )}
                      </p>
                    )}
                  </li>
                ),
              )}
            </ul>
          </Panel>

          <Panel title={s.method.title}>
            <ul className="max-w-3xl list-disc space-y-2 ps-5 text-[14px] leading-relaxed text-ink-2">
              {s.method.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <p className="mt-4 text-[12px] text-ink-3">{s.updated.replace("{time}", fmtTime(data.generatedAt))}</p>
          </Panel>
        </div>
      )}
    </Page>
  );
}
