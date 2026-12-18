"use client";
import Link from "next/link";
import { LabelScanButton } from "@/components/label-scan";
import { useCallback, useEffect, useState } from "react";
import { FormAlert } from "@/components/form";
import { useS } from "@/components/providers";
import { StatusChip, useDate } from "@/components/status-chip";
import { Btn, linkBtn } from "@/components/ui";
import { api } from "@/lib/client/api";
import type { Item } from "@/lib/domain";
import { isOpen } from "@/lib/status";
import { donateStrings } from "@/lib/strings/donate";
import { itemStrings } from "@/lib/strings/items";

type Row = Item & { photos: number };
type Filter = "all" | "open" | "done";

export function AccountItems() {
  const s = useS(itemStrings);
  const d = useS(donateStrings);
  const fmt = useDate();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const load = useCallback(async () => {
    setFailed(false);
    const r = await api<{ items: Row[] }>("/api/items");
    if (r.ok && r.data) setRows(r.data.items);
    else setFailed(true);
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  if (failed)
    return (
      <div className="max-w-xl space-y-4">
        <FormAlert>{s.myItems.failed}</FormAlert>
        <Btn variant="secondary" onClick={load}>
          {s.myItems.retry}
        </Btn>
      </div>
    );
  if (!rows) return <p className="text-[15px] text-ink-2">{s.myItems.loading}</p>;
  if (!rows.length)
    return (
      <div className="max-w-xl rounded-2xl border border-dashed border-line-2 p-6">
        <p className="text-[15px] text-ink-2">{s.myItems.empty}</p>
        <Link href="/donate" className={`${linkBtn.primary} mt-4`}>
          {s.myItems.start}
        </Link>
      </div>
    );
  const shown = rows.filter((r) => (filter === "all" ? true : filter === "open" ? isOpen(r.status) : !isOpen(r.status)));
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="radiogroup" aria-label={s.myItems.filters.all} className="inline-flex rounded-[10px] border border-line-2 bg-card p-1">
          {(["all", "open", "done"] as const).map((f) => (
            <button
              key={f}
              role="radio"
              aria-checked={filter === f}
              onClick={() => setFilter(f)}
              className={`h-9 rounded-lg px-3 text-[14px] transition-colors duration-150 ${filter === f ? "bg-raised text-ink" : "text-ink-2 hover:text-ink"}`}
            >
              {s.myItems.filters[f]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <LabelScanButton />
          <Link href="/donate" className={linkBtn.secondary}>
            {s.myItems.add}
          </Link>
        </div>
      </div>
      <ul className="space-y-3">
        {shown.map((r) => (
          <li key={r.id}>
            <Link href={`/items/${r.id}`} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-card px-4 py-4 transition-colors duration-150 hover:border-line-2 sm:px-5">
              <span className="min-w-0">
                <span className="block text-[13px] text-ink-3">
                  {d.kinds[r.kind]} · <span className="font-mono" dir="ltr">{r.id}</span>
                </span>
                <span className="block truncate text-[16px] text-ink" dir="auto">
                  {r.name}
                </span>
                <span className="block text-[13px] text-ink-3">
                  {s.myItems.submitted.replace("{date}", fmt(r.createdAt))}
                  {r.photos > 0 && ` · ${s.myItems.photos.replace("{n}", String(r.photos))}`}
                </span>
              </span>
              <StatusChip status={r.status} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
