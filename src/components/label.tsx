"use client";
import { useId } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useT } from "./providers";
import { useReduce } from "./motion";
import { QR } from "./qr";
import { PathBadge } from "./pathway";
import type { Pathway } from "@/lib/types";

/** The product's object: a 2×5 blister of capsules, built in SVG with foil and clear domes. One cavity is already pushed through. */
export function Blister({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  const cols = 2;
  const rows = 5;
  const W = 260;
  const H = 420;
  const cw = 96;
  const ch = 58;
  const gx = (W - cols * cw) / (cols + 1);
  const gy = (H - rows * ch) / (rows + 1);
  const empty = [0, 1]; // row 0, col 1 has been used
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label="Blister pack of capsules">
      <defs>
        <linearGradient id={`foil${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d6d2ca" />
          <stop offset="0.28" stopColor="#f3f1ec" />
          <stop offset="0.5" stopColor="#cdc8be" />
          <stop offset="0.74" stopColor="#ebe8e2" />
          <stop offset="1" stopColor="#c4bfb5" />
        </linearGradient>
        <linearGradient id={`green${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2f7a55" />
          <stop offset="0.45" stopColor="#1d5c3f" />
          <stop offset="1" stopColor="#123d29" />
        </linearGradient>
        <linearGradient id={`cream${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffdf8" />
          <stop offset="0.5" stopColor="#f1ebdf" />
          <stop offset="1" stopColor="#d9d0bf" />
        </linearGradient>
        <radialGradient id={`dome${id}`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
          <stop offset="0.35" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.04" />
        </radialGradient>
        <filter id={`soft${id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#1f1b16" floodOpacity="0.22" />
        </filter>
      </defs>
      {/* foil card */}
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="18" fill={`url(#foil${id})`} stroke="#b9b3a8" strokeWidth="1" />
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="18" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1" transform="translate(0.8 0.8)" />
      {/* perforations between rows */}
      {Array.from({ length: rows - 1 }).map((_, r) => {
        const y = gy + (r + 1) * (ch + gy) - gy / 2;
        return <line key={r} x1="10" x2={W - 10} y1={y} y2={y} stroke="#a9a397" strokeWidth="1" strokeDasharray="2 4" />;
      })}
      <line x1={W / 2} x2={W / 2} y1="10" y2={H - 10} stroke="#a9a397" strokeWidth="1" strokeDasharray="2 4" />
      {Array.from({ length: rows }).map((_, r) =>
        Array.from({ length: cols }).map((_, c) => {
          const x = gx + c * (cw + gx);
          const y = gy + r * (ch + gy);
          const isEmpty = empty[0] === r && empty[1] === c;
          const cx = x + cw / 2;
          const cy = y + ch / 2;
          if (isEmpty)
            return (
              <g key={`${r}-${c}`}>
                <rect x={x + 4} y={y + 6} width={cw - 8} height={ch - 12} rx={(ch - 12) / 2} fill="#bdb7ab" />
                <path
                  d={`M${x + 14},${cy} l10,-12 l9,10 l11,-13 l10,12 l12,-10 l9,13 l10,-9 l3,9 l-6,10 l-11,-8 l-9,11 l-12,-9 l-10,10 l-11,-11 l-10,9 z`}
                  fill="#e9e6df"
                  stroke="#a59f93"
                  strokeWidth="0.8"
                />
              </g>
            );
          return (
            <g key={`${r}-${c}`}>
              {/* cavity shadow */}
              <rect x={x + 2} y={y + 4} width={cw - 4} height={ch - 4} rx={(ch - 4) / 2} fill="#1f1b16" opacity="0.08" />
              {/* capsule */}
              <g filter={`url(#soft${id})`}>
                <path d={`M${cx},${y + 9} h-${cw / 2 - 18} a${(ch - 18) / 2},${(ch - 18) / 2} 0 0 0 0,${ch - 18} h${cw / 2 - 18} z`} fill={`url(#green${id})`} />
                <path d={`M${cx},${y + 9} h${cw / 2 - 18} a${(ch - 18) / 2},${(ch - 18) / 2} 0 0 1 0,${ch - 18} h-${cw / 2 - 18} z`} fill={`url(#cream${id})`} />
                <line x1={cx} x2={cx} y1={y + 9} y2={y + ch - 9} stroke="#1f1b16" strokeOpacity="0.18" />
                <rect x={x + 16} y={y + 14} width={cw - 32} height="5" rx="2.5" fill="#ffffff" opacity="0.4" />
              </g>
              {/* clear plastic dome */}
              <rect x={x} y={y} width={cw} height={ch} rx={ch / 2} fill={`url(#dome${id})`} stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1.2" />
              <rect x={x} y={y} width={cw} height={ch} rx={ch / 2} fill="none" stroke="#1f1b16" strokeOpacity="0.12" strokeWidth="0.8" />
            </g>
          );
        }),
      )}
    </svg>
  );
}

export interface LabelData {
  id?: string;
  name: string;
  category: string;
  form: string;
  qty: string;
  expiry: string;
  condition: string;
  area: string;
  pathway: Pathway | null;
  expiryTone?: "ok" | "soon" | "past";
}

/** Signature: the record set as a pharmacy dispensing label with a tear-off stub. */
export function DispensingLabel({ d, qrUrl, className = "", notch = "var(--color-page)", placeholderName, print }: { d: LabelData; qrUrl?: string; className?: string; notch?: string; placeholderName?: string; print?: number }) {
  const { t } = useT();
  const reduce = useReduce();
  const printing = print !== undefined && !reduce;
  const fields: [string, string, string?][] = [
    [t.label.qty, d.qty],
    [t.label.expiry, d.expiry, d.expiryTone === "past" ? "text-dispose" : d.expiryTone === "soon" ? "text-assess" : ""],
    [t.label.status, d.condition],
    [t.label.area, d.area],
  ];
  return (
    <motion.div
      initial={printing ? { clipPath: "inset(0 0 100% 0)", y: -6 } : false}
      animate={{ clipPath: "inset(0 0 0% 0)", y: 0 }}
      transition={{ duration: 1.1, delay: print ?? 0, ease: [0.65, 0, 0.35, 1] }}
      className={`relative overflow-hidden rounded-xl border border-line bg-[#fffdf8] shadow-[0_1px_2px_rgba(31,27,22,0.06),0_12px_32px_-12px_rgba(31,27,22,0.22)] ${className}`}
    >
      <div className="p-5">
        <div className="flex items-center justify-between text-[13px] text-ink-3">
          <span>EcoRx {t.brandSub}</span>
          <span>{t.label.title}</span>
        </div>
        <p className={`mt-4 text-[22px] font-medium leading-tight transition-colors duration-200 ${d.name ? "text-ink" : "text-ink-3"}`} dir="auto">
          {d.name || placeholderName}
        </p>
        <p className="mt-1 text-sm text-ink-2">
          {d.category}, {d.form}
        </p>
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3">
          {fields.map(([k, v, tone]) => (
            <div key={k}>
              <dt className="text-[13px] text-ink-3">{k}</dt>
              <dd className={`tnum text-[15px] text-ink transition-colors duration-200 ${tone ?? ""}`}>
                <motion.bdi key={v} initial={{ opacity: 0.2, y: 3 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="inline-block">
                  {v}
                </motion.bdi>
              </dd>
            </div>
          ))}
        </dl>
      </div>
      {/* tear line with punched notches */}
      <div className="relative h-0 border-t border-dashed border-line-2">
        <span className="absolute -start-[9px] -top-[8px] h-4 w-4 rounded-full shadow-[inset_0_0_0_1px_rgb(31_27_22/0.09)]" style={{ background: notch }} />
        <span className="absolute -end-[9px] -top-[8px] h-4 w-4 rounded-full shadow-[inset_0_0_0_1px_rgb(31_27_22/0.09)]" style={{ background: notch }} />
      </div>
      <div className="flex items-center justify-between gap-4 p-5">
        <div className="min-w-0">
          <p className="font-mono text-[19px] font-medium text-ink" dir="ltr">
            {d.id ?? "ERX-···-······"}
          </p>
          <div className="relative mt-2 h-6">
            <AnimatePresence mode="popLayout" initial={false}>
              {d.pathway ? (
                <motion.span
                  key={d.pathway}
                  className="absolute start-0 top-0"
                  initial={{ opacity: 0, scale: 1.25, rotate: -4 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                >
                  <PathBadge p={d.pathway} />
                </motion.span>
              ) : (
                <span className="text-[13px] text-ink-3">—</span>
              )}
            </AnimatePresence>
          </div>
        </div>
        {qrUrl && <QR value={qrUrl} size={64} />}
      </div>
    </motion.div>
  );
}
