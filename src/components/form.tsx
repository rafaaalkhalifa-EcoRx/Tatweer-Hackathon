"use client";
import { forwardRef, useId, useState } from "react";
import { useT } from "./providers";
import { inputCls } from "./ui";
import { EMIRATES, EMIRATE_AREAS, type Area, type Emirate } from "@/lib/types";
import { AreaOptions } from "./emirate";

export function FieldRow({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-[15px] text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-err`} className="mt-2 text-sm text-dispose">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-2 text-sm text-ink-3">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string | null };

export const TextInput = forwardRef<HTMLInputElement, InputProps>(function TextInput({ label, hint, error, id, className = "", ...rest }, ref) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldRow id={fid} label={label} hint={hint} error={error}>
      <input
        ref={ref}
        id={fid}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fid}-err` : hint ? `${fid}-hint` : undefined}
        className={`${inputCls} ${className}`}
        {...rest}
      />
    </FieldRow>
  );
});

export function PasswordInput({ show, hide, ...props }: InputProps & { show: string; hide: string }) {
  const [visible, setVisible] = useState(false);
  const auto = useId();
  const fid = props.id ?? auto;
  return (
    <FieldRow id={fid} label={props.label} hint={props.hint} error={props.error}>
      <div className="relative">
        <input
          {...props}
          id={fid}
          type={visible ? "text" : "password"}
          aria-invalid={props.error ? true : undefined}
          aria-describedby={props.error ? `${fid}-err` : props.hint ? `${fid}-hint` : undefined}
          className={`${inputCls} pe-20`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-controls={fid}
          className="absolute end-1.5 top-1/2 h-9 -translate-y-1/2 rounded-lg px-3 text-sm text-ink-2 transition-colors duration-150 hover:bg-raised hover:text-ink"
        >
          {visible ? hide : show}
        </button>
      </div>
    </FieldRow>
  );
}

export function SelectInput({ label, hint, error, id, children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint?: string; error?: string | null }) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldRow id={fid} label={label} hint={hint} error={error}>
      <select id={fid} aria-invalid={error ? true : undefined} aria-describedby={error ? `${fid}-err` : undefined} className={inputCls} {...rest}>
        {children}
      </select>
    </FieldRow>
  );
}

/** Emirate + area pair; resets the area when the emirate changes so the pair is always valid. */
export function PlaceFields({
  emirate,
  area,
  onChange,
  errors,
  labels,
}: {
  emirate: Emirate;
  area: Area;
  onChange: (e: Emirate, a: Area) => void;
  errors?: { emirate?: string | null; area?: string | null };
  labels: { emirate: string; area: string };
}) {
  const { t } = useT();
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <SelectInput
        label={labels.emirate}
        value={emirate}
        error={errors?.emirate}
        autoComplete="address-level1"
        onChange={(e) => {
          const em = e.target.value as Emirate;
          onChange(em, (EMIRATE_AREAS[em] as readonly Area[])[0]);
        }}
      >
        {EMIRATES.map((em) => (
          <option key={em} value={em}>
            {t.opts.emirate[em]}
          </option>
        ))}
      </SelectInput>
      <SelectInput label={labels.area} value={area} error={errors?.area} autoComplete="address-level2" onChange={(e) => onChange(emirate, e.target.value as Area)}>
        <AreaOptions emirate={emirate} />
      </SelectInput>
    </div>
  );
}

export function FormAlert({ tone = "error", children }: { tone?: "error" | "ok" | "info"; children: React.ReactNode }) {
  const cls =
    tone === "error"
      ? "border-dispose/30 bg-dispose-soft text-ink"
      : tone === "ok"
        ? "border-accent/30 bg-accent-soft text-accent-ink"
        : "border-line-2 bg-raised text-ink-2";
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-[10px] border px-4 py-3 text-[15px] leading-relaxed ${cls}`}>
      {children}
    </div>
  );
}
