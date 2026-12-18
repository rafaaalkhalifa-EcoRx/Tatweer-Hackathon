"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FormAlert } from "@/components/form";
import { useS, useT } from "@/components/providers";
import { ScreeningBadge } from "@/components/screening-panel";
import { StatusChip, useDate } from "@/components/status-chip";
import { Page, PageHead, inputCls } from "@/components/ui";
import { api } from "@/lib/client/api";
import { CONSUMABLES } from "@/lib/catalog/consumables";
import { medicineCategory, normalize } from "@/lib/catalog/medicines";
import { STATUSES, type Role, type Status } from "@/lib/domain";
import type { AdminRow } from "@/lib/server/admin";
import { addMonths, uaeToday } from "@/lib/screening";
import { adminStrings } from "@/lib/strings/admin";
import { donateStrings } from "@/lib/strings/donate";
import { STATUS_SHORT } from "@/lib/strings/status";
import { EMIRATES } from "@/lib/types";
import { placeLabel } from "@/components/emirate";
import { LabelScanButton } from "@/components/label-scan";
import { ItemDrawer } from "./item-drawer";
import { MethodsTab } from "./methods-tab";
import { PartnersTab } from "./partners-tab";
import { UsersTab } from "./users-tab";
import { ReportsTab } from "./reports-tab";

type Tab = "items" | "partners" | "methods" | "users" | "reports";

export function AdminView({ role }: { role: Role }) {
  const s = useS(adminStrings);
  const params = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("items");
  const tabs: Tab[] = role === "admin" ? ["items", "partners", "methods", "users", "reports"] : ["items", "reports"];
  const open = params.get("item");
  const setOpen = (id: string | null) => router.replace(id ? `/admin?item=${encodeURIComponent(id)}` : "/admin", { scroll: false });

  return (
    <Page className="max-w-[1320px]">
      <PageHead title={s.title} lead={s.lead} />
      {role === "reviewer_demo" && (
        <div className="mt-6">
          <FormAlert tone="info">{s.demoBanner}</FormAlert>
        </div>
      )}
      <div role="tablist" aria-label={s.title} className="-mx-6 mt-8 flex overflow-x-auto border-b border-line px-6 [scrollbar-width:none] sm:mx-0 sm:px-0">
        {tabs.map((k) => (
          <button
            key={k}
            role="tab"
            id={`atab-${k}`}
            aria-selected={tab === k}
            aria-controls={`apanel-${k}`}
            onClick={() => setTab(k)}
            className={`-mb-px min-h-11 flex-none whitespace-nowrap border-b-2 px-3 py-3 text-[15px] sm:px-4 transition-colors duration-150 ${tab === k ? "border-accent text-ink" : "border-transparent text-ink-2 hover:text-ink"}`}
          >
            {s.tabs[k]}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`apanel-${tab}`} aria-labelledby={`atab-${tab}`} className="pt-6">
        {tab === "items" && <ItemsTab onOpen={setOpen} />}
        {tab === "partners" && <PartnersTab />}
        {tab === "methods" && <MethodsTab />}
        {tab === "users" && <UsersTab />}
        {tab === "reports" && <ReportsTab role={role} />}
      </div>
      {open && <ItemDrawer id={open} role={role} onClose={() => setOpen(null)} />}
    </Page>
  );
}

interface Filters {
  q: string;
  kind: "" | "medicine" | "consumable";
  status: "" | Status;
  emirate: string;
  category: string;
  expiry: "" | "expired" | "90" | "180";
  flagged: boolean;
  demo: boolean;
}
const EMPTY: Filters = { q: "", kind: "", status: "", emirate: "", category: "", expiry: "", flagged: false, demo: false };

function ItemsTab({ onOpen }: { onOpen: (id: string) => void }) {
  const s = useS(adminStrings);
  const d = useS(donateStrings);
  const { t, lang } = useT();
  const fmt = useDate();
  const [rows, setRows] = useState<AdminRow[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [f, setF] = useState<Filters>(EMPTY);

  const load = useCallback(async () => {
    const r = await api<{ items: AdminRow[] }>("/api/admin/items");
    if (r.ok && r.data) setRows(r.data.items);
    else setErr(s.errors[(r.error ?? "server_error") as keyof typeof s.errors] ?? s.errors.server_error);
  }, [s]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const onChange = () => void load();
    window.addEventListener("erx:admin-changed", onChange);
    return () => window.removeEventListener("erx:admin-changed", onChange);
  }, [load]);

  const categoryOf = (r: AdminRow) => (r.kind === "medicine" ? medicineCategory(r.name) : (r.category ?? ""));
  const shown = useMemo(() => {
    if (!rows) return [];
    const today = uaeToday();
    const q = normalize(f.q);
    return rows.filter((r) => {
      if (!f.demo && r.sample) return false;
      if (f.kind && r.kind !== f.kind) return false;
      if (f.status && r.status !== f.status) return false;
      if (f.emirate && r.emirate !== f.emirate) return false;
      if (f.category && categoryOf(r) !== f.category) return false;
      if (f.flagged && !r.flagged) return false;
      if (f.expiry) {
        if (!r.expiry) return false;
        if (f.expiry === "expired" && r.expiry > today) return false;
        if (f.expiry === "90" && (r.expiry <= today || r.expiry > addMonths(today, 3))) return false;
        if (f.expiry === "180" && (r.expiry <= today || r.expiry > addMonths(today, 6))) return false;
      }
      if (q && !normalize(`${r.name} ${r.id}`).includes(q)) return false;
      return true;
    });
  }, [rows, f]);

  if (err) return <FormAlert>{err}</FormAlert>;
  if (!rows) return <p className="text-[15px] text-ink-2">{s.loading}</p>;
  const total = rows.filter((r) => f.demo || !r.sample).length;
  const sel = `${inputCls} h-11`;

  return (
    <div className="space-y-5">
      <div className="grid gap-3 rounded-2xl border border-line bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex gap-2 sm:col-span-2">
          <label className="min-w-0 flex-1">
            <span className="sr-only">{s.filters.search}</span>
            <input className={`${inputCls} h-11`} placeholder={s.filters.search} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
          </label>
          <LabelScanButton className="h-11 shrink-0" />
        </div>
        <select aria-label={s.filters.kind} className={sel} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as Filters["kind"], category: "" })}>
          <option value="">{`${s.filters.kind}: ${s.filters.any}`}</option>
          <option value="medicine">{d.kinds.medicine}</option>
          <option value="consumable">{d.kinds.consumable}</option>
        </select>
        <select aria-label={s.filters.status} className={sel} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as Filters["status"] })}>
          <option value="">{`${s.filters.status}: ${s.filters.any}`}</option>
          {STATUSES.map((x) => (
            <option key={x} value={x}>
              {STATUS_SHORT[lang][x]}
            </option>
          ))}
        </select>
        <select aria-label={s.filters.emirate} className={sel} value={f.emirate} onChange={(e) => setF({ ...f, emirate: e.target.value })}>
          <option value="">{`${s.filters.emirate}: ${s.filters.any}`}</option>
          {EMIRATES.map((e) => (
            <option key={e} value={e}>
              {t.opts.emirate[e]}
            </option>
          ))}
        </select>
        <select aria-label={s.filters.category} className={sel} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
          <option value="">{`${s.filters.category}: ${s.filters.any}`}</option>
          {f.kind !== "consumable" &&
            Object.entries(t.opts.category).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          {f.kind !== "medicine" &&
            CONSUMABLES.map((c) => (
              <option key={c.key} value={c.key}>
                {lang === "ar" ? c.ar : c.en}
              </option>
            ))}
        </select>
        <select aria-label={s.filters.expiry} className={sel} value={f.expiry} onChange={(e) => setF({ ...f, expiry: e.target.value as Filters["expiry"] })}>
          <option value="">{`${s.filters.expiry}: ${s.filters.any}`}</option>
          <option value="expired">{s.filters.expired}</option>
          <option value="90">{s.filters.within90}</option>
          <option value="180">{s.filters.within180}</option>
        </select>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 lg:col-span-2">
          <label className="flex items-center gap-2 text-[14px] text-ink">
            <input type="checkbox" className="h-4 w-4 accent-[var(--color-accent)]" checked={f.flagged} onChange={(e) => setF({ ...f, flagged: e.target.checked })} />
            {s.filters.flagged}
          </label>
          <label className="flex items-center gap-2 text-[14px] text-ink">
            <input type="checkbox" className="h-4 w-4 accent-[var(--color-accent)]" checked={f.demo} onChange={(e) => setF({ ...f, demo: e.target.checked })} />
            {s.filters.demo}
          </label>
          {JSON.stringify(f) !== JSON.stringify(EMPTY) && (
            <button className="text-[14px] text-accent hover:underline" onClick={() => setF(EMPTY)}>
              {s.filters.clear}
            </button>
          )}
        </div>
      </div>
      <p className="text-[14px] text-ink-3" aria-live="polite">
        {s.filters.count.replace("{n}", String(shown.length)).replace("{total}", String(total))}
      </p>
      {!shown.length ? (
        <p className="rounded-2xl border border-dashed border-line-2 p-6 text-[15px] text-ink-2">{s.empty}</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-card">
          <table className="w-full min-w-[860px] text-start text-[14px]">
            <thead className="border-b border-line bg-raised/60 text-ink-3">
              <tr>
                {(["item", "status", "screening", "place", "expiry", "submitted"] as const).map((k) => (
                  <th key={k} scope="col" className="px-4 py-3 text-start font-normal">
                    {s.table[k]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.slice(0, 400).map((r) => (
                <tr key={r.id} className="cursor-pointer border-b border-line last:border-0 hover:bg-raised/50" onClick={() => onOpen(r.id)}>
                  <td className="px-4 py-3">
                    <button className="text-start" onClick={(e) => { e.stopPropagation(); onOpen(r.id); }}>
                      <span className="block text-[15px] text-ink" dir="auto">
                        {r.name}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-ink-3">
                        <span className="font-mono" dir="ltr">{r.id}</span>
                        <span>{d.kinds[r.kind]}</span>
                        {r.flagged && <span className="rounded bg-assess-soft px-1.5 text-ink">{s.flaggedTag}</span>}
                        {r.sample && <span className="rounded bg-sunk px-1.5 text-ink-2">{s.demoTag}</span>}
                        {!r.sample && !r.userId && <span className="rounded bg-sunk px-1.5 text-ink-2">{s.legacyTag}</span>}
                      </span>
                    </button>
                  </td>
                  <td className="px-4 py-3"><StatusChip status={r.status} /></td>
                  <td className="px-4 py-3"><ScreeningBadge result={r.screening.result} /></td>
                  <td className="px-4 py-3 text-ink-2">{placeLabel(t, r.emirate, r.area)}</td>
                  <td className="px-4 py-3 tabular-nums text-ink-2">{r.expiry ? fmt(r.expiry + "T12:00:00Z") : "—"}</td>
                  <td className="px-4 py-3 tabular-nums text-ink-2">{fmt(r.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
