"use client";
import { motion } from "motion/react";
import { useId, useMemo, useState } from "react";

/** Main chart: one series, smooth line, hairline grid, mono axis labels, hover readout. */
export function LineChart({ data, height = 300, locale = "en-GB", label }: { data: { date: string; count: number }[]; height?: number; locale?: string; label: string }) {
  const id = useId().replace(/:/g, "");
  const W = 760;
  const H = height;
  const pad = { t: 12, r: 8, b: 28, l: 28 };
  const max = Math.max(4, Math.ceil(Math.max(...data.map((d) => d.count)) / 2) * 2);
  const [hi, setHi] = useState<number | null>(null);
  const pts = useMemo(
    () => data.map((d, i) => [pad.l + (i / Math.max(1, data.length - 1)) * (W - pad.l - pad.r), pad.t + (1 - d.count / max) * (H - pad.t - pad.b)] as const),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, max, H],
  );
  // monotone cubic (no overshoot below zero)
  const line = useMemo(() => {
    if (pts.length < 2) return "";
    const n = pts.length;
    const dx = pts.slice(1).map((p, i) => p[0] - pts[i][0]);
    const m = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / dx[i]);
    const tan = pts.map((_, i) => (i === 0 ? m[0] : i === n - 1 ? m[n - 2] : m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2));
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < n - 1; i++) {
      const h = dx[i] / 3;
      d += ` C${pts[i][0] + h},${pts[i][1] + tan[i] * h} ${pts[i + 1][0] - h},${pts[i + 1][1] - tan[i + 1] * h} ${pts[i + 1][0]},${pts[i + 1][1]}`;
    }
    return d;
  }, [pts]);
  const base = H - pad.b;
  const area = pts.length ? `${line} L${pts[pts.length - 1][0]},${base} L${pts[0][0]},${base} Z` : "";
  const fmt = (s: string) => new Date(s + "T00:00:00").toLocaleDateString(locale, { day: "numeric", month: "short" });
  const ticks = [0, max / 2, max];

  return (
    <div className="relative" dir="ltr">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full"
        role="img"
        aria-label={label}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * W;
          setHi(Math.max(0, Math.min(data.length - 1, Math.round(((x - pad.l) / (W - pad.l - pad.r)) * (data.length - 1)))));
        }}
        onPointerLeave={() => setHi(null)}
      >
        <defs>
          <linearGradient id={`f${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1d5c3f" stopOpacity="0.14" />
            <stop offset="1" stopColor="#1d5c3f" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((tk) => {
          const y = pad.t + (1 - tk / max) * (H - pad.t - pad.b);
          return (
            <g key={tk}>
              <line x1={pad.l} x2={W - pad.r} y1={y} y2={y} stroke="rgb(31 27 22 / 0.08)" />
              <text x={pad.l - 10} y={y + 4} textAnchor="end" fontSize="11" fill="#756c60" fontFamily="var(--font-mono)">
                {tk}
              </text>
            </g>
          );
        })}
        <motion.path d={area} fill={`url(#f${id})`} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: 0.9 }} />
        <motion.path d={line} fill="none" stroke="#1d5c3f" strokeWidth="2" strokeLinejoin="round" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.4, ease: [0.65, 0, 0.35, 1] }} />
        {[0, Math.floor((data.length - 1) / 2), data.length - 1].map((i) =>
          data[i] ? (
            <text key={i} x={pts[i][0]} y={H - 8} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} fontSize="11" fill="#756c60" fontFamily="var(--font-mono)">
              {fmt(data[i].date)}
            </text>
          ) : null,
        )}
        {hi !== null && pts[hi] && (
          <g>
            <line x1={pts[hi][0]} x2={pts[hi][0]} y1={pad.t} y2={base} stroke="rgb(31 27 22 / 0.16)" />
            <circle cx={pts[hi][0]} cy={pts[hi][1]} r="4" fill="#fdfbf7" stroke="#1d5c3f" strokeWidth="2" />
          </g>
        )}
      </svg>
      {hi !== null && data[hi] && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-md bg-ink px-2 py-1 font-mono text-[12px] text-card"
          style={{ left: `${(pts[hi][0] / W) * 100}%`, top: `${(pts[hi][1] / H) * 100}%`, marginTop: -10 }}
        >
          {fmt(data[hi].date)}: {data[hi].count}
        </div>
      )}
    </div>
  );
}

/** Parts of a whole: one stacked bar. */
export function StackBar({ parts }: { parts: { key: string; value: number; color: string }[] }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  return (
    <div className="flex h-3 gap-0.5 overflow-hidden rounded-[3px]">
      {parts.map((p) =>
        p.value ? <motion.div key={p.key} initial={{ flexGrow: 0 }} animate={{ flexGrow: p.value / total }} transition={{ duration: 0.6 }} style={{ background: p.color, flexBasis: 0 }} /> : null,
      )}
    </div>
  );
}

/** Ranked list with thin neutral bars. */
export function Ranked({ rows }: { rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={r.label}>
          <div className="flex items-baseline justify-between gap-3 text-[15px]">
            <span className="truncate text-ink-2">{r.label}</span>
            <span className="tnum font-mono text-[13px] text-ink">{r.value}</span>
          </div>
          <div className="mt-1.5 h-1 rounded-full bg-sunk">
            <motion.div
              className="h-full origin-left rounded-full bg-ink-3/70 rtl:origin-right"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: r.value / max }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.05 * i, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Validated categorical order (light surface): green, amber, blue. */
export const SERIES = ["#2f8159", "#b87a24", "#4a7fc0"] as const;

/** Several series over the same months, one y-axis, crosshair tooltip. */
export function MultiLine({
  months,
  series,
  locale,
  label,
}: {
  months: string[];
  series: { name: string; values: number[]; color: string }[];
  locale: string;
  label: string;
}) {
  const W = 760;
  const H = 280;
  const pad = { t: 14, r: 12, b: 28, l: 30 };
  const peak = Math.max(4, ...series.flatMap((s) => s.values));
  const max = Math.ceil(peak / 4) * 4;
  const x = (i: number) => pad.l + (i / Math.max(1, months.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const [hi, setHi] = useState<number | null>(null);
  const fmt = (m: string) => new Date(m + "-01T00:00:00Z").toLocaleDateString(locale, { month: "short", year: "2-digit", timeZone: "UTC" });
  return (
    <div className="relative" dir="ltr">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full"
        role="img"
        aria-label={label}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          setHi(Math.max(0, Math.min(months.length - 1, Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (months.length - 1)))));
        }}
        onPointerLeave={() => setHi(null)}
      >
        {[0, max / 2, max].map((tk) => (
          <g key={tk}>
            <line x1={pad.l} x2={W - pad.r} y1={y(tk)} y2={y(tk)} stroke="rgb(31 27 22 / 0.08)" />
            <text x={pad.l - 10} y={y(tk) + 4} textAnchor="end" fontSize="11" fill="#756c60" fontFamily="var(--font-mono)">
              {tk}
            </text>
          </g>
        ))}
        {[0, Math.floor((months.length - 1) / 2), months.length - 1].map((i) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === months.length - 1 ? "end" : "middle"} fontSize="11" fill="#756c60" fontFamily="var(--font-mono)">
            {fmt(months[i])}
          </text>
        ))}
        {series.map((s, si) => (
          <motion.polyline
            key={s.name}
            points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
            fill="none"
            stroke={s.color}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.1, delay: si * 0.15, ease: [0.65, 0, 0.35, 1] }}
          />
        ))}
        {hi !== null && (
          <g>
            <line x1={x(hi)} x2={x(hi)} y1={pad.t} y2={H - pad.b} stroke="rgb(31 27 22 / 0.16)" />
            {series.map((s) => (
              <circle key={s.name} cx={x(hi)} cy={y(s.values[hi])} r="4.5" fill={s.color} stroke="#fdfbf7" strokeWidth="2" />
            ))}
          </g>
        )}
      </svg>
      {hi !== null && (
        <div
          className="pointer-events-none absolute top-2 z-10 min-w-36 -translate-x-1/2 rounded-lg border border-line-2 bg-card px-3 py-2 text-[12px] shadow-sm"
          style={{ left: `${Math.min(85, Math.max(15, (x(hi) / W) * 100))}%` }}
        >
          <p className="font-mono text-ink-3">{fmt(months[hi])}</p>
          {series.map((s) => (
            <p key={s.name} className="mt-0.5 flex items-center justify-between gap-3 text-ink">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: s.color }} aria-hidden />
                {s.name}
              </span>
              <span className="tnum font-mono">{s.values[hi]}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

/** Stage counts as horizontal bars on one scale. */
export function StageBars({ rows }: { rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,11rem)_1fr_3.5rem] items-center gap-3 text-[14px]">
          <span className="truncate text-ink-2">{r.label}</span>
          <span className="h-5 rounded-[4px] bg-sunk">
            <motion.span
              className="block h-full origin-left rounded-[4px] bg-accent rtl:origin-right"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: r.value / max }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.06 * i, ease: [0.22, 1, 0.36, 1] }}
            />
          </span>
          <span className="tnum text-end font-mono text-ink">{r.value}</span>
        </li>
      ))}
    </ul>
  );
}
