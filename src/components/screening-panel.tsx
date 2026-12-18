"use client";
import type { Screening, ScreeningResult } from "@/lib/domain";
import { donateStrings } from "@/lib/strings/donate";
import { useS } from "./providers";

const TONE: Record<ScreeningResult, { box: string; dot: string }> = {
  meets_preliminary: { box: "border-accent/30 bg-accent-soft", dot: "bg-accent" },
  specialist_review: { box: "border-assess/35 bg-assess-soft", dot: "bg-assess" },
  does_not_meet: { box: "border-dispose/30 bg-dispose-soft", dot: "bg-dispose" },
};

export function ScreeningBadge({ result }: { result: ScreeningResult }) {
  const s = useS(donateStrings);
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-2.5 py-1 text-[13px] text-ink">
      <span className={`h-2 w-2 shrink-0 rounded-full ${TONE[result].dot}`} aria-hidden />
      {s.screening.results[result]}
    </span>
  );
}

export function ScreeningPanel({ screening, live = false }: { screening: Screening; live?: boolean }) {
  const s = useS(donateStrings);
  const t = TONE[screening.result];
  return (
    <div className={`rounded-xl border p-4 ${t.box}`} aria-live={live ? "polite" : undefined}>
      <p className="text-[13px] text-ink-2">{s.screening.title}</p>
      <p className="mt-1 flex items-center gap-2 text-[16px] text-ink">
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${t.dot}`} aria-hidden />
        {s.screening.results[screening.result]}
      </p>
      {screening.reasons.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 ps-5 text-[14px] leading-relaxed text-ink-2">
          {screening.reasons.map((r) => (
            <li key={r}>{s.screening.reasons[r]}</li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-[13px] leading-relaxed text-ink-3">{s.screening.note}</p>
    </div>
  );
}
