"use client";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useMemo, useState } from "react";
import { Combobox } from "@/components/combobox";
import { FieldRow, FormAlert, SelectInput, TextInput } from "@/components/form";
import { useS, useT } from "@/components/providers";
import { Scanner } from "@/components/scanner";
import { ScreeningPanel } from "@/components/screening-panel";
import { Btn, Choice, inputCls } from "@/components/ui";
import { CONSUMABLES } from "@/lib/catalog/consumables";
import { MEDICINES, searchMedicines, type MedicineEntry } from "@/lib/catalog/medicines";
import { CONTROLLED, MED_PACKAGING, QUANTITY_UNITS, type ConsumableCategory } from "@/lib/domain";
import { parseGs1, type Gs1Data } from "@/lib/gs1";
import { api } from "@/lib/client/api";
import type { GtinSuggestion } from "@/lib/server/gtin";
import { screenItem } from "@/lib/screening";
import { scanStrings } from "@/lib/strings/scan";
import { donateStrings } from "@/lib/strings/donate";
import { FORMS, type Form } from "@/lib/types";
import { toDigits, toInput, type ConsDraft, type Draft, type MedDraft } from "./draft";
import { PhotoPicker } from "./photo-picker";

const reveal = { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 }, transition: { duration: 0.22 } };

export function ItemEditor({ draft, onSave, onCancel }: { draft: Draft; onSave: (d: Draft) => void; onCancel: () => void }) {
  const s = useS(donateStrings);
  const [d, setD] = useState<Draft>(draft);
  const [showErrors, setShowErrors] = useState(false);
  const { input, errors } = useMemo(() => toInput(d), [d]);
  const screening = input ? screenItem(input) : null;
  const err = (k: string) => (showErrors && errors[k] ? s.errors[errors[k] as keyof typeof s.errors] : null);

  function save() {
    if (!input) {
      setShowErrors(true);
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid=true], [data-invalid=true]")?.focus());
      return;
    }
    onSave(d);
  }

  return (
    <section aria-label={s.kinds[d.kind]} className="rounded-2xl border border-line-2 bg-card p-5 sm:p-7">
      <p className="text-[13px] text-ink-3">{s.kinds[d.kind]}</p>
      <div className="mt-4 space-y-6">
        {d.kind === "medicine" ? (
          <MedicineFields d={d} set={(p) => setD((cur) => ({ ...cur, ...p }) as MedDraft)} err={err} />
        ) : (
          <ConsumableFields d={d} set={(p) => setD((cur) => ({ ...cur, ...p }) as ConsDraft)} err={err} />
        )}
        <PhotoPicker photos={d.photos} name={d.name} onChange={(photos) => setD({ ...d, photos } as Draft)} />
        {screening && <ScreeningPanel screening={screening} live />}
        {showErrors && !input && (
          <p role="alert" className="text-[15px] text-dispose">
            {s.errors.itemsInvalid}
          </p>
        )}
        <div className="flex flex-wrap gap-3 border-t border-line pt-5">
          <Btn type="button" onClick={save}>
            {s.saveItem}
          </Btn>
          <Btn type="button" variant="secondary" onClick={onCancel}>
            {s.cancel}
          </Btn>
        </div>
      </div>
    </section>
  );
}

type Err = (k: string) => string | null;

function YesNo<T extends string>({ label, value, options, onChange, error, hint, name }: { label: string; value: T | ""; options: { value: T; label: string }[]; onChange: (v: T) => void; error: string | null; hint?: string; name: string }) {
  return (
    <fieldset data-invalid={error ? true : undefined} tabIndex={error ? -1 : undefined} className="outline-none">
      <legend className="mb-2 text-[15px] text-ink">{label}</legend>
      {hint && <p className="-mt-1 mb-2 text-sm text-assess">{hint}</p>}
      <Choice name={name} options={options} value={value as T} onChange={onChange} cols={options.length === 2 ? 2 : 3} />
      {error && <p className="mt-2 text-sm text-dispose">{error}</p>}
    </fieldset>
  );
}

function MedicineFields({ d, set, err }: { d: MedDraft; set: (p: Partial<MedDraft>) => void; err: Err }) {
  const s = useS(donateStrings);
  const { t, lang } = useT();
  const entry = useMemo(() => (d.fromList ? MEDICINES.find((m) => m.name === d.name) : undefined), [d.fromList, d.name]);
  const forms: Form[] = entry ? entry.forms : [...FORMS];
  const named = d.name.trim().length >= 2 && (d.fromList || d.name.trim().length >= 2);
  const detailed = named && d.expiry !== "";

  function pick(m: MedicineEntry) {
    set({
      name: m.name,
      ingredient: m.name,
      fromList: true,
      strength: m.strengths[0],
      strengthOther: false,
      form: m.forms.length === 1 ? m.forms[0] : "",
      refrigeration: m.fridge ? "yes" : d.refrigeration,
      controlled: m.controlled ? "yes" : d.controlled,
    });
  }

  function fromScan(p: Gs1Data, hint: GtinSuggestion | null) {
    const patch: Partial<MedDraft> = { gtin: p.gtin, ...(p.expiry ? { expiry: p.expiry } : {}), ...(p.batch ? { batch: p.batch } : {}) };
    if (hint && hint.kind === "medicine" && !named) {
      const m = MEDICINES.find((x) => x.name === hint.name);
      if (m) {
        pick(m);
        Object.assign(patch, { strength: hint.strength || m.strengths[0], form: (m.forms as string[]).includes(hint.form ?? "") ? (hint.form as Form) : m.forms.length === 1 ? m.forms[0] : "" });
        if (hint.strength && !m.strengths.includes(hint.strength)) patch.strengthOther = true;
      } else Object.assign(patch, { name: hint.name, fromList: false, strength: hint.strength, strengthOther: true, form: (FORMS as readonly string[]).includes(hint.form ?? "") ? (hint.form as Form) : "" });
    }
    set(patch);
  }

  return (
    <>
      <PackScan kind="medicine" named={named} onData={fromScan} />
      <Combobox<MedicineEntry>
        label={s.med.search}
        hint={s.med.searchHint}
        placeholder={s.med.searchPlaceholder}
        error={err("name")}
        value={d.name}
        onInput={(v) => set({ name: v, fromList: false })}
        search={(q) => searchMedicines(q)}
        itemKey={(m) => m.name}
        renderItem={(m) => (
          <span className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="text-ink">{lang === "ar" ? m.ar : m.name}</span>
            <span className="text-[13px] text-ink-3" dir="auto">{lang === "ar" ? m.name : m.ar}</span>
          </span>
        )}
        onPick={pick}
        emptyText={s.med.noMatch}
        freeTextOption={{ label: (q) => s.med.notInList.replace("{q}", q), onPick: (q) => set({ name: q, fromList: false, ingredient: "" }) }}
      />
      <AnimatePresence initial={false}>
        {named && (
          <motion.div key="details" {...reveal} className="space-y-6">
            <div className="grid gap-5 sm:grid-cols-2">
              {entry && !d.strengthOther ? (
                <SelectInput
                  label={s.med.strength}
                  value={d.strength}
                  onChange={(e) => (e.target.value === "__other" ? set({ strengthOther: true, strength: "" }) : set({ strength: e.target.value }))}
                >
                  {entry.strengths.map((x) => (
                    <option key={x} value={x}>
                      {x}
                    </option>
                  ))}
                  <option value="__other">{s.med.strengthOther}</option>
                </SelectInput>
              ) : (
                <TextInput label={s.med.strengthOtherLabel} value={d.strength} onChange={(e) => set({ strength: e.target.value })} maxLength={60} dir="auto" error={err("strength")} />
              )}
              <SelectInput label={s.med.form} value={d.form} onChange={(e) => set({ form: e.target.value as Form })} error={err("form")}>
                <option value="" disabled>
                  —
                </option>
                {forms.map((f) => (
                  <option key={f} value={f}>
                    {t.opts.form[f]}
                  </option>
                ))}
              </SelectInput>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <TextInput label={s.med.quantity} inputMode="numeric" value={d.quantity} onChange={(e) => set({ quantity: toDigits(e.target.value) })} error={err("quantity")} maxLength={3} />
              <TextInput label={s.med.unitsPerBox} hint={s.med.unitsPerBoxHint} inputMode="numeric" value={d.unitsPerBox} onChange={(e) => set({ unitsPerBox: toDigits(e.target.value) })} error={err("unitsPerBox")} maxLength={5} />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <TextInput label={s.med.expiry} hint={s.med.expiryHint} type="date" value={d.expiry} onChange={(e) => set({ expiry: e.target.value })} error={err("expiry")} min="2000-01-01" max="2100-12-31" />
              <TextInput label={s.med.batch} value={d.batch} onChange={(e) => set({ batch: e.target.value })} error={err("batch")} maxLength={40} dir="ltr" autoCapitalize="characters" />
            </div>
          </motion.div>
        )}
        {detailed && (
          <motion.div key="condition" {...reveal} className="space-y-6">
            <YesNo
              name={s.med.packaging}
              label={s.med.packaging}
              value={d.packaging}
              onChange={(v) => set({ packaging: v })}
              error={err("packaging")}
              options={MED_PACKAGING.map((p) => ({ value: p, label: s.med.packOptions[p] }))}
            />
            <YesNo
              name={s.med.storage}
              label={s.med.storage}
              value={d.storage}
              onChange={(v) => set({ storage: v })}
              error={err("storage")}
              options={(["yes", "no", "unsure"] as const).map((v) => ({ value: v, label: s.med.storageOptions[v] }))}
            />
            <YesNo
              name={s.med.fridge}
              label={s.med.fridge}
              hint={entry?.fridge ? s.med.fridgeHint : undefined}
              value={d.refrigeration}
              onChange={(v) => set({ refrigeration: v })}
              error={err("refrigeration")}
              options={(["yes", "no"] as const).map((v) => ({ value: v, label: s.med.yesNo[v] }))}
            />
            <YesNo
              name={s.med.controlled}
              label={s.med.controlled}
              hint={entry?.controlled ? s.med.controlledHint : undefined}
              value={d.controlled}
              onChange={(v) => set({ controlled: v })}
              error={err("controlled")}
              options={CONTROLLED.map((v) => ({ value: v, label: s.med.controlledOptions[v] }))}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function ConsumableFields({ d, set, err }: { d: ConsDraft; set: (p: Partial<ConsDraft>) => void; err: Err }) {
  const s = useS(donateStrings);
  const { lang } = useT();
  const cat = CONSUMABLES.find((c) => c.key === d.category);
  function fromScan(p: Gs1Data, hint: GtinSuggestion | null) {
    const patch: Partial<ConsDraft> = { gtin: p.gtin, ...(p.expiry ? { expiry: p.expiry, noExpiry: false } : {}) };
    if (hint && hint.kind === "consumable" && !d.name.trim()) {
      const c = CONSUMABLES.find((x) => x.key === hint.category);
      Object.assign(patch, { name: hint.name, ...(c ? { category: c.key as ConsumableCategory } : {}) });
    }
    set(patch);
  }
  return (
    <>
      <PackScan kind="consumable" named={d.name.trim().length > 0} onData={fromScan} />
      <fieldset data-invalid={err("category") ? true : undefined} tabIndex={err("category") ? -1 : undefined} className="outline-none">
        <legend className="mb-2 text-[15px] text-ink">{s.cons.category}</legend>
        <div role="radiogroup" aria-label={s.cons.category} className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {CONSUMABLES.map((c) => {
            const on = d.category === c.key;
            return (
              <button
                key={c.key}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => set({ category: c.key as ConsumableCategory, noExpiry: c.usuallyExpires ? d.noExpiry : true })}
                className={`min-h-14 rounded-[10px] border px-4 py-2.5 text-start transition-colors duration-150 ${on ? "border-accent bg-accent-soft" : "border-[#968b7b] bg-card hover:border-ink-2"}`}
              >
                <span className="block text-[15px] text-ink">{lang === "ar" ? c.ar : c.en}</span>
                <span className="block text-[13px] text-ink-3">{lang === "ar" ? c.examples.ar : c.examples.en}</span>
              </button>
            );
          })}
        </div>
        {err("category") && <p className="mt-2 text-sm text-dispose">{err("category")}</p>}
      </fieldset>
      <AnimatePresence initial={false}>
        {cat && (
          <motion.div key="cons-details" {...reveal} className="space-y-6">
            <TextInput label={s.cons.name} placeholder={s.cons.namePlaceholder} value={d.name} onChange={(e) => set({ name: e.target.value })} error={err("name")} maxLength={120} dir="auto" />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextInput label={s.cons.quantity} inputMode="numeric" value={d.quantity} onChange={(e) => set({ quantity: toDigits(e.target.value) })} error={err("quantity")} maxLength={4} />
              <SelectInput label={s.cons.unit} value={d.unit} onChange={(e) => set({ unit: e.target.value as ConsDraft["unit"] })}>
                {QUANTITY_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {s.cons.units[u]}
                  </option>
                ))}
              </SelectInput>
            </div>
            <div className="space-y-3">
              {!d.noExpiry && (
                <TextInput label={s.cons.expiry} type="date" value={d.expiry} onChange={(e) => set({ expiry: e.target.value })} error={err("expiry")} min="2000-01-01" max="2100-12-31" />
              )}
              <label className="flex cursor-pointer items-center gap-3 text-[15px] text-ink">
                <input type="checkbox" className="h-5 w-5 accent-[var(--color-accent)]" checked={d.noExpiry} onChange={(e) => set({ noExpiry: e.target.checked, expiry: "" })} />
                {s.cons.noExpiry}
              </label>
            </div>
            <YesNo
              name={s.cons.packaging}
              label={s.cons.packaging}
              hint={cat.mustBeSealedOriginal ? s.cons.sealedRule : undefined}
              value={d.packaging}
              onChange={(v) => set({ packaging: v })}
              error={err("packaging")}
              options={(["sealed", "unsealed"] as const).map((v) => ({ value: v, label: s.cons.packOptions[v] }))}
            />
            <FieldRow id="storage-notes" label={s.cons.storageNotes} hint={s.cons.storageNotesHint} error={err("storageNotes")}>
              <textarea id="storage-notes" className={`${inputCls} h-24 py-3`} value={d.storageNotes} onChange={(e) => set({ storageNotes: e.target.value })} maxLength={300} dir="auto" />
            </FieldRow>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function PackScan({ kind, named, onData }: { kind: "medicine" | "consumable"; named: boolean; onData: (p: Gs1Data, hint: GtinSuggestion | null) => void }) {
  const sc = useS(scanStrings);
  const { lang } = useT();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const close = useCallback(() => setOpen(false), []);
  const onCode = useCallback(
    (text: string) => {
      const p = parseGs1(text);
      if (!p) return false;
      setOpen(false);
      const sep = lang === "ar" ? "، " : ", ";
      const filled = [p.expiry && sc.fields.expiry, kind === "medicine" && p.batch && sc.fields.batch].filter(Boolean) as string[];
      const base = filled.length ? sc.filled.replace("{fields}", filled.join(sep)) : p.gtin ? sc.readOnly : sc.nothing;
      setNote(base);
      void (async () => {
        const hint = p.gtin && !named ? await api<{ suggestion: GtinSuggestion | null }>(`/api/gtin/${p.gtin}`).then((r) => (r.ok ? (r.data?.suggestion ?? null) : null)) : null;
        const usable = hint && hint.kind === kind ? hint : null;
        onData(p, usable);
        if (usable) setNote(`${base} ${sc.known.replace("{name}", [usable.name, usable.strength].filter(Boolean).join(" "))}`);
      })();
      return true;
    },
    [onData, sc, lang, kind, named],
  );
  return (
    <div className="space-y-3 rounded-xl border border-dashed border-line-2 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[460px] text-[14px] leading-relaxed text-ink-2">{kind === "medicine" ? sc.lead.medicine : sc.lead.consumable}</p>
        <Btn type="button" variant="secondary" onClick={() => setOpen(true)}>
          {sc.packButton}
        </Btn>
      </div>
      {note && <FormAlert tone="info">{note}</FormAlert>}
      {open && <Scanner mode="pack" onCode={onCode} onClose={close} />}
    </div>
  );
}
