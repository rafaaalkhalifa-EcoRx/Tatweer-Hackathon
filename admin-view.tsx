"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useT } from "@/components/providers";
import { Btn, inputCls, Page, PageHead } from "@/components/ui";
import { ICheck, ISearch, IX } from "@/components/icons";
import { PathBadge } from "@/components/pathway";
import { DEMO_PASSCODE, getRecord, getStorage, listRecords, resetDemo, RepoError, setPathway } from "@/lib/repo";
import { daysUntil, suggestPathway } from "@/lib/rules";
import { PATHWAYS, type MedicineRecord, type Pathway, type RecordEvent } from "@/lib/types";
import { EmiratePicker, placeLabel } from "@/components/emirate";

const KEY = "erx-admin";

export function AdminView() {
  const [pass, setPass] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPass(sessionStorage.getItem(KEY));
    } catch {}
    setChecked(true);
  }, []);
  if (!checked) return <div className="min-h-[60vh]" />;
  if (!pass)
    return (
      <Gate
        onOk={(p) => {
          try {
            sessionStorage.setItem(KEY, p);
          } catch {}
          setPass(p);
        }}
      />
    );
  return (
    <Console
      pass={pass}
      onLock={() => {
        try {
          sessionStorage.removeItem(KEY);
        } catch {}
        setPass(null);
      }}
    />
  );
}

async function verify(p: string) {
  const r = await fetch("/api/records/__verify__", { method: "PATCH", headers: { "content-type": "application/json", "x-admin-key": p }, body: JSON.stringify({ pathway: "assessment", note: "" }) });
  return r.status !== 403;
}

function Gate({ onOk }: { onOk: (p: string) => void }) {
  const { t } = useT();
  const [v, setV] = useState("");
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <Page className="max-w-[440px] pt-20 sm:pt-28">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const p = v.trim();
          const ok = (await getStorage()) === "database" ? p.length > 0 && (await verify(p)) : p === DEMO_PASSCODE;
          setBusy(false);
          if (ok) onOk(p);
          else setErr(true);
        }}
      >
        <h1 className="text-[32px] font-medium text-ink">{t.admin.gateTitle}</h1>
        <label htmlFor="pc" className="mt-8 block text-[15px] text-ink">
          {t.admin.passcode}
        </label>
        <input
          id="pc"
          type="password"
          dir="ltr"
          autoComplete="off"
          autoFocus
          className={`${inputCls} mt-2`}
          value={v}
          aria-invalid={err}
          aria-describedby="pc-hint"
          onChange={(e) => {
            setV(e.target.value);
            setErr(false);
          }}
        />
        <p id="pc-hint" className={`mt-2 text-sm ${err ? "text-dispose" : "text-ink-3"}`}>
          {err ? (
            t.admin.wrong
          ) : (
            <>
              {t.admin.passHint} <span className="font-mono text-ink-2">{DEMO_PASSCODE}</span>
            </>
          )}
        </p>
        <Btn type="submit" className="mt-8" disabled={busy}>
          {t.admin.enter}
        </Btn>
      </form>
    </Page>
  );
}

type Filter = "all" | Pathway;
type Source = "all" | "user" | "sample";

function Console({ pass, onLock }: { pass: string; onLock: () => void }) {
  const { t, emirate } = useT();
  const [records, setRecords] = useState<MedicineRecord[] | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [source, setSource] = useState<Source>("all");
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(() => {
    listRecords().then(setRecords).catch(() => setRecords([]));
  }, []);
  useEffect(() => {
    load();
    window.addEventListener("erx:changed", load);
    return () => window.removeEventListener("erx:changed", load);
  }, [load]);

  const counts = useMemo(() => {
    const c = { all: 0, assessment: 0, recovery: 0, disposal: 0 } as Record<Filter, number>;
    for (const r of records ?? []) {
      if (emirate !== "all" && r.emirate !== emirate) continue;
      c.all++;
      c[r.pathway]++;
    }
    return c;
  }, [records, emirate]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (records ?? []).filter(
      (r) =>
        (emirate === "all" || r.emirate === emirate) &&
        (filter === "all" || r.pathway === filter) &&
        (source === "all" || (source === "sample" ? r.sample : !r.sample)) &&
        (!s || r.id.toLowerCase().includes(s) || r.name.toLowerCase().includes(s)),
    );
  }, [records, q, filter, source, emirate]);

  const dt = (s: string) => new Date(s).toLocaleDateString(t.locale, { day: "numeric", month: "short" });

  const exportCsv = () => {
    const head = ["id", "name", "category", "form", "quantity", "expiry", "condition", "packaging", "emirate", "area", "pathway", "rule_proposal", "reviewed_at", "created_at", "sample"];
    const rows = shown.map((r) => [r.id, r.name, r.category, r.form, r.quantity, r.expiry, r.condition, r.packaging, r.emirate, r.area, r.pathway, r.suggested, r.reviewedAt ?? "", r.createdAt, r.sample ? "yes" : "no"]);
    const csv = [head, ...rows].map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = `ecorx-aldhafra-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <Page>
      <PageHead title={t.admin.title}>
        <div className="flex flex-wrap gap-2">
          <Btn variant="secondary" onClick={exportCsv}>
            {t.admin.export}
          </Btn>
          <Btn
            variant="quiet"
            onClick={async () => {
              if (!confirm(t.admin.resetConfirm)) return;
              try {
                await resetDemo(pass);
              } catch {}
            }}
          >
            {t.admin.reset}
          </Btn>
          <Btn variant="quiet" onClick={onLock}>
            {t.admin.logout}
          </Btn>
        </div>
      </PageHead>

      <div className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="tablist" className="flex flex-wrap gap-1">
          {(["all", ...PATHWAYS] as Filter[]).map((k) => {
            const on = filter === k;
            return (
              <button
                key={k}
                role="tab"
                aria-selected={on}
                onClick={() => setFilter(k)}
                className={`flex h-9 items-center gap-2 rounded-lg px-3 text-[15px] transition-colors duration-150 ${on ? "bg-raised text-ink" : "text-ink-2 hover:text-ink"}`}
              >
                {k === "all" ? t.admin.all : t.paths[`${k}Short` as const]}
                <span className="tnum font-mono text-[13px] text-ink-3">{records ? counts[k] : ""}</span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2">
          <EmiratePicker className="[&_select]:h-10 [&_select]:rounded-[10px]" />
          <select value={source} onChange={(e) => setSource(e.target.value as Source)} className={`${inputCls.replace("w-full", "").replace("h-12", "")} h-10 w-36 text-[15px]`} aria-label={t.admin.userOnly}>
            <option value="all">{t.admin.all}</option>
            <option value="user">{t.admin.userOnly}</option>
            <option value="sample">{t.admin.sampleOnly}</option>
          </select>
          <div className="relative">
            <ISearch size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-3" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.admin.search} aria-label={t.admin.search} className={`${inputCls.replace("w-full", "").replace("h-12", "")} h-10 w-56 ps-9 text-[15px]`} />
          </div>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-line bg-card">
        <div className="hidden grid-cols-[10rem_minmax(0,1.6fr)_4rem_7rem_7rem_11rem_6rem] gap-4 border-b border-line px-5 py-3 text-[13px] text-ink-3 lg:grid">
          <span>{t.admin.cols.id}</span>
          <span>{t.admin.cols.medicine}</span>
          <span className="text-end">{t.admin.cols.qty}</span>
          <span>{t.admin.cols.expiry}</span>
          <span>{t.admin.cols.status}</span>
          <span>{t.admin.cols.pathway}</span>
          <span>{t.admin.cols.date}</span>
        </div>
        {!records ? (
          <div className="h-96" aria-busy="true" />
        ) : shown.length === 0 ? (
          <p className="p-10 text-center text-[15px] text-ink-3">{t.admin.empty}</p>
        ) : (
          <ul className="divide-y divide-line">
            {shown.map((r, i) => {
              const d = daysUntil(r.expiry);
              return (
                <motion.li key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3, delay: Math.min(i, 10) * 0.03 }}>
                  <button
                    onClick={() => setOpen(r.id)}
                    className="grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-3.5 text-start transition-colors duration-150 hover:bg-page focus-visible:bg-page lg:min-h-14 lg:grid-cols-[10rem_minmax(0,1.6fr)_4rem_7rem_7rem_11rem_6rem]"
                  >
                    <span className="font-mono text-[13px] text-ink-2" dir="ltr">
                      {r.id}
                    </span>
                    <span className="justify-self-end lg:hidden">
                      <PathBadge p={r.pathway} />
                    </span>
                    <span className="col-span-2 min-w-0 lg:col-span-1">
                      <span className="block truncate text-[15px] text-ink" dir="auto">
                        {r.name}
                      </span>
                      <span className="block truncate text-[13px] text-ink-3">
                        {t.opts.form[r.form]}, {placeLabel(t, r.emirate, r.area)}
                        {r.sample ? `, ${t.common.sample.toLowerCase()}` : ""}
                      </span>
                    </span>
                    <span className="tnum hidden text-end text-[15px] text-ink lg:block">{r.quantity}</span>
                    <span className={`tnum hidden font-mono text-[13px] lg:block ${d <= 0 ? "text-dispose" : d < 90 ? "text-assess" : "text-ink-2"}`} dir="ltr">
                      {r.expiry}
                    </span>
                    <span className="hidden text-[15px] text-ink-2 lg:block">{t.opts.condition[r.condition]}</span>
                    <span className="hidden lg:block">
                      <PathBadge p={r.pathway} />
                    </span>
                    <span className="tnum hidden text-[13px] text-ink-3 lg:block">{dt(r.createdAt)}</span>
                  </button>
                </motion.li>
              );
            })}
          </ul>
        )}
      </div>
      {records && (
        <p className="tnum mt-3 font-mono text-[13px] text-ink-3">
          {shown.length} {t.admin.records}
        </p>
      )}

      <AnimatePresence>{open && <Drawer id={open} pass={pass} onClose={() => setOpen(null)} onAuthFail={onLock} />}</AnimatePresence>
    </Page>
  );
}

function Drawer({ id, pass, onClose, onAuthFail }: { id: string; pass: string; onClose: () => void; onAuthFail: () => void }) {
  const { t } = useT();
  const [data, setData] = useState<{ record: MedicineRecord; events: RecordEvent[] } | null>(null);
  const [choice, setChoice] = useState<Pathway>("assessment");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    getRecord(id).then((d) => {
      setData(d);
      if (d) {
        setChoice(d.record.pathway);
        setNote(d.record.note);
      }
    });
  }, [id]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  const s = data ? suggestPathway(data.record, new Date(data.record.createdAt)) : null;
  const off = t.dir === "rtl" ? "-100%" : "100%";

  const save = async () => {
    setBusy(true);
    setErr("");
    try {
      await setPathway(id, choice, note, pass);
      setDone(true);
      setTimeout(() => setDone(false), 1800);
      load();
    } catch (e) {
      if (e instanceof RepoError && e.code === "forbidden") onAuthFail();
      else setErr(t.reg.errors.save_failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={onClose} className="fixed inset-0 z-50 bg-ink/25" />
      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-label={t.admin.drawerTitle}
        initial={{ x: off }}
        animate={{ x: 0 }}
        exit={{ x: off }}
        transition={{ duration: 0.35 }}
        className="fixed inset-y-0 end-0 z-50 flex w-full max-w-[480px] flex-col border-s border-line bg-card"
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-6">
          <p className="text-[17px] text-ink">{t.admin.drawerTitle}</p>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-lg text-ink-2 hover:bg-raised" aria-label={t.nav.close}>
            <IX size={18} />
          </button>
        </div>
        {!data ? (
          <div className="flex-1" aria-busy="true" />
        ) : (
          <div className="flex-1 space-y-8 overflow-y-auto p-6">
            <div>
              <p className="font-mono text-[13px] text-ink-3" dir="ltr">
                {data.record.id}
              </p>
              <h2 className="mt-1 text-[22px] font-medium text-ink" dir="auto">
                {data.record.name}
              </h2>
              <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-[15px]">
                {[
                  [t.reg.category, t.opts.category[data.record.category]],
                  [t.reg.form, t.opts.form[data.record.form]],
                  [t.reg.quantity, String(data.record.quantity)],
                  [t.reg.expiry, data.record.expiry],
                  [t.reg.condition, t.opts.condition[data.record.condition]],
                  [t.reg.packaging, t.opts.packaging[data.record.packaging]],
                  [t.reg.emirate, placeLabel(t, data.record.emirate, data.record.area)],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-[13px] text-ink-3">{k}</dt>
                    <dd className="tnum text-ink">
                      <bdi>{v}</bdi>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {s && (
              <div className="rounded-xl bg-page p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[15px] text-ink-2">{t.reg.proposed}</p>
                  <PathBadge p={s.pathway} />
                </div>
                <ul className="mt-2 text-sm text-ink-3">
                  {s.reasons.map((r) => (
                    <li key={r}>{t.reasons[r]}</li>
                  ))}
                </ul>
                {choice !== s.pathway && (
                  <button onClick={() => setChoice(s.pathway)} className="mt-3 text-sm text-accent underline decoration-accent/30 underline-offset-4">
                    {t.admin.apply}
                  </button>
                )}
              </div>
            )}

            <fieldset>
              <legend className="mb-3 text-[15px] text-ink">{t.admin.assign}</legend>
              <div className="space-y-2">
                {PATHWAYS.map((p) => {
                  const on = choice === p;
                  return (
                    <label
                      key={p}
                      className={`flex cursor-pointer items-start gap-3 rounded-[10px] border p-3.5 transition-colors duration-150 ${on ? "border-ink-3 bg-page" : "border-line-2 hover:bg-page"}`}
                    >
                      <input type="radio" name="pathway" checked={on} onChange={() => setChoice(p)} className="mt-1 accent-[var(--color-accent)]" />
                      <span>
                        <span className="block text-[15px] text-ink">{t.paths[p]}</span>
                        <span className="mt-0.5 block text-[13px] text-ink-3">{t.paths[`${p}Desc` as const]}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="mt-3 text-[13px] text-ink-3">{t.paths.note}</p>
            </fieldset>

            <div>
              <label htmlFor="note" className="mb-2 block text-[15px] text-ink">
                {t.admin.note}
              </label>
              <textarea id="note" rows={3} maxLength={400} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t.admin.notePh} className={`${inputCls} h-auto py-3`} />
            </div>

            <div>
              <p className="mb-3 text-[15px] text-ink">{t.track.timeline}</p>
              <ol className="space-y-3">
                {data.events.map((e) => (
                  <li key={e.id} className="grid grid-cols-[1fr_auto] gap-3 text-sm">
                    <span className="text-ink-2">
                      {e.action === "registered" ? t.track.registered : e.action === "pathway_changed" ? t.track.changed : t.track.noted}
                      {e.to && e.action !== "registered" ? `: ${t.paths[`${e.to as Pathway}Short` as const]}` : ""}
                      {e.note && <span className="block text-ink-3">{e.note}</span>}
                    </span>
                    <span className="tnum font-mono text-[13px] text-ink-3">{new Date(e.at).toLocaleDateString(t.locale, { day: "numeric", month: "short" })}</span>
                  </li>
                ))}
              </ol>
              <Link href={`/track/${data.record.id}`} className="mt-4 inline-block text-sm text-accent underline decoration-accent/30 underline-offset-4">
                {t.reg.done.track}
              </Link>
            </div>
          </div>
        )}
        <div className="flex items-center gap-3 border-t border-line p-4">
          <Btn onClick={save} disabled={busy || !data} className="min-w-28">
            {done ? (
              <>
                <ICheck size={16} /> {t.admin.saved}
              </>
            ) : busy ? (
              t.admin.saving
            ) : (
              t.admin.save
            )}
          </Btn>
          {err && <p className="text-sm text-dispose">{err}</p>}
        </div>
      </motion.aside>
    </>
  );
}
