"use client";
import { motion } from "motion/react";

export function Page({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-[1200px] px-6 pb-8 pt-12 sm:pt-16 ${className}`}>{children}</div>;
}

export function PageHead({ title, lead, children }: { title: string; lead?: string; children?: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="flex flex-wrap items-end justify-between gap-6">
      <div className="min-w-0">
        <h1 className="text-[32px] font-medium leading-tight text-ink sm:text-[40px]">{title}</h1>
        {lead && <p className="mt-2 max-w-xl text-[17px] text-ink-2">{lead}</p>}
      </div>
      {children}
    </motion.div>
  );
}

export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: string; error?: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block text-[15px] text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-2 text-sm text-dispose" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-2 text-sm text-ink-3">{hint}</p>
      ) : null}
    </div>
  );
}

export const inputCls =
  "h-12 w-full rounded-[10px] border border-[#968b7b] bg-card px-4 text-base text-ink outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-ink-3/70 focus:border-accent focus:shadow-[0_0_0_3px_rgba(29,92,63,0.14)] aria-[invalid=true]:border-dispose";

export function Choice<T extends string>({
  options,
  value,
  onChange,
  cols = 3,
  name,
}: {
  options: { value: T; label: string; desc?: string }[];
  value: T;
  onChange: (v: T) => void;
  cols?: 2 | 3 | 4;
  name: string;
}) {
  const grid = cols === 2 ? "grid-cols-2" : cols === 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2 sm:grid-cols-3";
  return (
    <div role="radiogroup" aria-label={name} className={`grid gap-2 ${grid}`}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`min-h-12 rounded-[10px] border px-4 py-3 text-start transition-colors duration-150 ${
              on ? "border-accent bg-accent-soft text-ink" : "border-[#968b7b] bg-card text-ink hover:border-ink-2"
            }`}
          >
            <span className="block text-[15px]">{o.label}</span>
            {o.desc && <span className="mt-0.5 block text-[13px] text-ink-3">{o.desc}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Btn({
  children,
  variant = "primary",
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "quiet" }) {
  const v =
    variant === "primary"
      ? "bg-accent text-white hover:bg-accent-ink"
      : variant === "secondary"
        ? "border border-line-2 bg-card text-ink hover:bg-raised"
        : "text-ink-2 hover:bg-raised hover:text-ink";
  return (
    <button
      {...rest}
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-[10px] px-5 text-[15px] transition-[background-color,color,transform] duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${v} ${className}`}
    >
      {children}
    </button>
  );
}

export const linkBtn = {
  primary: "inline-flex h-11 items-center justify-center rounded-[10px] bg-accent px-5 text-[15px] text-white transition-colors duration-150 hover:bg-accent-ink",
  secondary: "inline-flex h-11 items-center justify-center rounded-[10px] border border-line-2 bg-card px-5 text-[15px] text-ink transition-colors duration-150 hover:bg-raised",
};
