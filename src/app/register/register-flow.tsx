"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { useT } from "@/components/providers";
import { Btn, Choice, Field, inputCls, linkBtn, Page, PageHead } from "@/components/ui";
import { ICheck, ICopy } from "@/components/icons";
import { DispensingLabel } from "@/components/label";
import { createRecord, RepoError } from "@/lib/repo";
import { daysUntil, looksPersonal, suggestPathway } from "@/lib/rules";
import { CATEGORIES, EMIRATE_AREAS, EMIRATES, FORMS, type Area, type Category, type Condition, type Emirate, type Form, type MedicineRecord, type Packaging } from "@/lib/types";
import { AreaOptions, placeLabel } from "@/components/emirate";

interface FormState {
  name: string;
  category: Category;
  form: Form;
  quantity: string;
  expiry: string;
  condition: Condition;
  packaging: Packaging;
  emirate: Emirate;
  area: Area;
}
const initial: FormState = {
  name: "",
  category: "analgesic",
  form: "tablet",
  quantity: "",
  expiry: "",
  condition: "unused",
  packaging: "sealed",
  emirate: "abu_dhabi",
  area: "madinat_zayed",
};
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

export function RegisterFlow() {
  const { t, emirate: chosen } = useT();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [f, setF] = useState<FormState>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [saved, setSaved] = useState<MedicineRecord | null>(null);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setF((s) => ({ ...s, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
    setFormError("");
  };

  // Start from the emirate the visitor chose in the header.
  useEffect(() => {
    if (chosen !== "all") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setF((s) => (s.emirate === chosen ? s : { ...s, emirate: chosen, area: EMIRATE_AREAS[chosen][0] as Area }));
    }
  }, [chosen]);

  const qty = Number(f.quantity);
  const suggestion = useMemo(
    () => (isDate(f.expiry) ? suggestPathway({ condition: f.condition, packaging: f.packaging, form: f.form, expiry: f.expiry }) : null),
    [f.condition, f.packaging, f.form, f.expiry],
  );

  const check = (s: number) => {
    const e: Record<string, string> = {};
    if (s === 0) {
      const n = f.name.trim();
      if (n.length < 2 || n.length > 80) e.name = t.reg.errors.name;
      else if (looksPersonal(n)) e.name = t.reg.errors.personal_data;
    }
    if (s === 1) {
      if (!Number.isInteger(qty) || qty < 1 || qty > 500) e.quantity = t.reg.errors.quantity;
      if (!isDate(f.expiry)) e.expiry = t.reg.errors.expiry;
    }
    if (s === 2 && f.condition === "unused" && isDate(f.expiry) && daysUntil(f.expiry) <= 0) e.condition = t.reg.errors.expiry_mismatch;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const go = (d: number) => {
    if (d > 0 && !check(step)) return;
    setDir(d);
    setStep((s) => Math.max(0, Math.min(2, s + d)));
  };

  const submit = async () => {
    if (!check(2)) return;
    setBusy(true);
    try {
      const rec = await createRecord({ ...f, name: f.name.trim(), quantity: qty });
      setSaved(rec);
      window.scrollTo({ top: 0 });
    } catch (err) {
      const code = err instanceof RepoError ? err.code : "save_failed";
      setFormError((t.reg.errors as Record<string, string>)[code] ?? t.reg.errors.save_failed);
    } finally {
      setBusy(false);
    }
  };

  if (saved)
    return (
      <Done
        rec={saved}
        onAnother={() => {
          setSaved(null);
          setF(initial);
          setStep(0);
        }}
      />
    );

  const days = isDate(f.expiry) ? daysUntil(f.expiry) : null;

  return (
    <Page>
      <PageHead title={t.reg.title} lead={t.reg.lead} />
      <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16">
        <div>
          <ol className="grid grid-cols-3 gap-2" aria-label={t.reg.title}>
            {t.reg.steps.map((s, i) => (
              <li key={s} aria-current={i === step ? "step" : undefined}>
                <div className="h-1 overflow-hidden rounded-full bg-sunk">
                  <motion.div className="h-full bg-accent" initial={false} animate={{ scaleX: i <= step ? 1 : 0 }} style={{ originX: t.dir === "rtl" ? 1 : 0 }} transition={{ duration: 0.4 }} />
                </div>
                <p className={`mt-2 text-sm ${i === step ? "text-ink" : "text-ink-3"}`}>
                  <span className="font-mono">{i + 1}</span> {s}
                </p>
              </li>
            ))}
          </ol>

          <form
            className="mt-10"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (step < 2) go(1);
              else submit();
            }}
          >
            <AnimatePresence mode="wait" custom={dir} initial={false}>
              <motion.div
                key={step}
                initial={{ opacity: 0, x: dir * (t.dir === "rtl" ? -12 : 12) }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="min-h-[340px] space-y-8"
              >
                {step === 0 && (
                  <>
                    <Field label={t.reg.name} hint={t.reg.nameHint} error={errors.name} htmlFor="name">
                      <input
                        id="name"
                        autoFocus
                        autoComplete="off"
                        className={inputCls}
                        placeholder={t.reg.namePh}
                        value={f.name}
                        maxLength={80}
                        aria-invalid={!!errors.name}
                        onChange={(e) => set("name", e.target.value)}
                      />
                    </Field>
                    <Field label={t.reg.category} htmlFor="category">
                      <select id="category" className={inputCls} value={f.category} onChange={(e) => set("category", e.target.value as Category)}>
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {t.opts.category[c]}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label={t.reg.form}>
                      <Choice name={t.reg.form} cols={4} value={f.form} onChange={(v) => set("form", v)} options={FORMS.map((x) => ({ value: x, label: t.opts.form[x] }))} />
                    </Field>
                  </>
                )}
                {step === 1 && (
                  <>
                    <div className="grid gap-8 sm:grid-cols-2">
                      <Field label={t.reg.quantity} hint={t.reg.quantityHint} error={errors.quantity} htmlFor="qty">
                        <input
                          id="qty"
                          inputMode="numeric"
                          autoFocus
                          className={`${inputCls} tnum`}
                          value={f.quantity}
                          aria-invalid={!!errors.quantity}
                          onChange={(e) => set("quantity", e.target.value.replace(/[^\d]/g, "").slice(0, 3))}
                        />
                      </Field>
                      <Field label={t.reg.expiry} error={errors.expiry} htmlFor="expiry">
                        <input
                          id="expiry"
                          type="date"
                          className={`${inputCls} tnum`}
                          value={f.expiry}
                          min="2015-01-01"
                          max="2040-12-31"
                          aria-invalid={!!errors.expiry}
                          onChange={(e) => {
                            set("expiry", e.target.value);
                            if (isDate(e.target.value) && daysUntil(e.target.value) <= 0) set("condition", "expired");
                          }}
                        />
                      </Field>
                    </div>
                    <div className="grid gap-8 sm:grid-cols-2">
                      <Field label={t.reg.emirate} htmlFor="emirate">
                        <select
                          id="emirate"
                          className={inputCls}
                          value={f.emirate}
                          onChange={(e) => {
                            const em = e.target.value as Emirate;
                            setF((s) => ({ ...s, emirate: em, area: EMIRATE_AREAS[em][0] as Area }));
                          }}
                        >
                          {EMIRATES.map((em) => (
                            <option key={em} value={em}>
                              {t.opts.emirate[em]}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label={t.reg.area} htmlFor="area">
                        <select id="area" className={inputCls} value={f.area} onChange={(e) => set("area", e.target.value as Area)}>
                          <AreaOptions emirate={f.emirate} />
                        </select>
                      </Field>
                    </div>
                  </>
                )}
                {step === 2 && (
                  <>
                    <Field label={t.reg.condition} error={errors.condition}>
                      <Choice
                        name={t.reg.condition}
                        value={f.condition}
                        onChange={(v) => set("condition", v)}
                        options={(["unused", "expired", "damaged"] as const).map((c) => ({ value: c, label: t.opts.condition[c], desc: t.opts.conditionDesc[c] }))}
                      />
                    </Field>
                    <Field label={t.reg.packaging}>
                      <Choice name={t.reg.packaging} cols={2} value={f.packaging} onChange={(v) => set("packaging", v)} options={(["sealed", "opened"] as const).map((c) => ({ value: c, label: t.opts.packaging[c] }))} />
                    </Field>
                  </>
                )}
              </motion.div>
            </AnimatePresence>

            {formError && (
              <p role="alert" className="mt-6 text-sm text-dispose">
                {formError}
              </p>
            )}
            <div className="mt-8 flex items-center gap-3 border-t border-line pt-6">
              {step < 2 ? (
                <Btn type="submit">{t.reg.next}</Btn>
              ) : (
                <Btn type="submit" disabled={busy}>
                  {busy ? t.reg.submitting : t.reg.submit}
                </Btn>
              )}
              {step > 0 && (
                <Btn type="button" variant="quiet" onClick={() => go(-1)}>
                  {t.reg.back}
                </Btn>
              )}
            </div>
          </form>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-3 text-[15px] text-ink-2">{t.reg.preview}</p>
          <DispensingLabel
            placeholderName={t.reg.namePh}
            d={{
              name: f.name.trim(),
              category: t.opts.category[f.category],
              form: t.opts.form[f.form],
              qty: f.quantity || "—",
              expiry: f.expiry || "—",
              expiryTone: days === null ? undefined : days <= 0 ? "past" : days < 90 ? "soon" : "ok",
              condition: `${t.opts.condition[f.condition]}, ${t.opts.packaging[f.packaging].toLowerCase()}`,
              area: placeLabel(t, f.emirate, f.area),
              pathway: suggestion?.pathway ?? null,
            }}
          />
          {suggestion && (
            <div className="mt-4 text-sm">
              <p className="text-ink-2">{t.reg.proposed}</p>
              <ul className="mt-1 text-ink-3">
                {suggestion.reasons.map((r) => (
                  <li key={r}>{t.reasons[r]}</li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </Page>
  );
}

function Done({ rec, onAnother }: { rec: MedicineRecord; onAnother: () => void }) {
  const { t } = useT();
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? `${window.location.origin}/track/${rec.id}` : `/track/${rec.id}`;
  const days = daysUntil(rec.expiry);
  return (
    <Page className="max-w-[880px]">
      <div className="grid items-center gap-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.4, delay: 1.1, ease: [0.22, 1, 0.36, 1] }} className="grid h-10 w-10 place-items-center rounded-full bg-accent-soft text-accent">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4, delay: 1.3 }} />
            </svg>
          </motion.span>
          <h1 className="mt-6 text-[32px] font-medium text-ink sm:text-[40px]">{t.reg.done.title}</h1>
          <p className="mt-3 text-[17px] text-ink-2">{t.reg.done.lead}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/track/${rec.id}`} className={linkBtn.primary}>
              {t.reg.done.track}
            </Link>
            <Btn variant="secondary" onClick={onAnother}>
              {t.reg.done.another}
            </Btn>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, rotate: 0 }} animate={{ opacity: 1, rotate: 1.5 }} transition={{ duration: 0.4 }}>
          <DispensingLabel
            print={0.15}
            qrUrl={url}
            d={{
              id: rec.id,
              name: rec.name,
              category: t.opts.category[rec.category],
              form: t.opts.form[rec.form],
              qty: String(rec.quantity),
              expiry: rec.expiry,
              expiryTone: days <= 0 ? "past" : days < 90 ? "soon" : "ok",
              condition: t.opts.condition[rec.condition],
              area: placeLabel(t, rec.emirate, rec.area),
              pathway: rec.pathway,
            }}
          />
          <button
            onClick={() =>
              navigator.clipboard?.writeText(rec.id).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1600);
              })
            }
            className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm text-ink-2 transition-colors duration-150 hover:bg-raised hover:text-ink"
          >
            {copied ? <ICheck size={16} /> : <ICopy size={16} />} {copied ? t.reg.done.copied : t.reg.done.copy}
          </button>
        </motion.div>
      </div>
    </Page>
  );
}
