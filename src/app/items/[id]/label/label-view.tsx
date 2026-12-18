"use client";
import Link from "next/link";
import { useS } from "@/components/providers";
import { QR } from "@/components/qr";
import { useDate } from "@/components/status-chip";
import { Btn, Page } from "@/components/ui";
import type { Item } from "@/lib/domain";
import { donateStrings } from "@/lib/strings/donate";
import { labelStrings } from "@/lib/strings/label";

type Label = Pick<Item, "id" | "name" | "strength" | "quantity" | "unit" | "expiry" | "sample">;

export function LabelView({ label, link }: { label: Label; link: string }) {
  const s = useS(labelStrings);
  const d = useS(donateStrings);
  const fmt = useDate();
  return (
    <Page className="max-w-[720px]">
      <div className="print:hidden">
        <Link href={`/items/${label.id}`} className="text-[15px] text-accent hover:underline">
          {s.back}
        </Link>
        <h1 className="mt-4 text-[28px] text-ink">{s.title}</h1>
        <p className="mt-2 max-w-[560px] text-[15px] leading-relaxed text-ink-2">{s.lead}</p>
        <Btn className="mt-5" onClick={() => window.print()}>
          {s.print}
        </Btn>
      </div>
      <article className="mt-8 flex w-full max-w-[420px] items-center gap-5 rounded-xl border-2 border-dashed border-ink-3 bg-white p-5 text-[#1f1b16] print:mt-0 print:border-solid" aria-label={s.title}>
        <QR value={link} size={112} className="shrink-0" />
        <div className="min-w-0">
          <p className="text-[13px] font-semibold tracking-wide">EcoRx</p>
          <p className="mt-1 whitespace-nowrap font-mono text-[16px] leading-tight sm:text-[19px]" dir="ltr">
            {label.id}
          </p>
          <p className="mt-2 text-[15px] leading-snug" dir="auto">
            {label.name} {label.strength}
          </p>
          <p className="mt-1 text-[13px]">
            {label.quantity} {d.cons.units[label.unit]}
            {label.expiry && (
              <>
                {" · "}
                <span className="whitespace-nowrap">{s.expires.replace("{date}", fmt(label.expiry))}</span>
              </>
            )}
          </p>
          {label.sample && <p className="mt-1 text-[12px]">{s.demo}</p>}
          <p className="mt-2 text-[11px] leading-snug">{s.note}</p>
        </div>
      </article>
    </Page>
  );
}
