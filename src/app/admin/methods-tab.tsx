"use client";
import { useCallback, useEffect, useState } from "react";
import { FieldRow, FormAlert, SelectInput, TextInput } from "@/components/form";
import { useS, useT } from "@/components/providers";
import { useDate } from "@/components/status-chip";
import { Btn, inputCls } from "@/components/ui";
import { api } from "@/lib/client/api";
import { CONSUMABLES } from "@/lib/catalog/consumables";
import { CONSUMABLE_CATEGORIES } from "@/lib/domain";
import { ENV_KEYS, type MethodStatus } from "@/lib/methods";
import type { MethodRecord } from "@/lib/server/methods";
import { adminStrings } from "@/lib/strings/admin";
import { impactStrings } from "@/lib/strings/impact";
import { methodStrings } from "@/lib/strings/methods";
import { CATEGORIES } from "@/lib/types";
import type { EnvKey } from "@/lib/impact";

type FactorRow = { scope: string; perPack: string; perUnit: string };

export function MethodsTab() {
  const m = useS(methodStrings);
  const s = useS(adminStrings);
  const [rows, setRows] = useState<MethodRecord[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await api<{ methods: MethodRecord[] }>("/api/admin/methods");
    if (r.ok && r.data) setRows(r.data.methods);
    else setErr(s.errors.server_error);
  }, [s.errors.server_error]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[20px] text-ink">{m.title}</h2>
          <p className="mt-1 max-w-[720px] text-[15px] leading-relaxed text-ink-2">{m.lead}</p>
        </div>
        {!adding && <Btn onClick={() => setAdding(true)}>{m.add}</Btn>}
      </div>
      {err && <FormAlert>{err}</FormAlert>}
      {adding && (
        <MethodForm
          onDone={() => {
            setAdding(false);
            void load();
          }}
          onCancel={() => setAdding(false)}
        />
      )}
      {rows && rows.length === 0 && <p className="text-ink-3">{m.empty}</p>}
      {rows && (
        <ul className="space-y-4">
          {rows.map((r) => (
            <MethodCard key={r.id} row={r} onChanged={load} />
          ))}
        </ul>
      )}
    </section>
  );
}

function scopeLabel(scope: string, t: ReturnType<typeof useT>["t"], lang: string, m: (typeof methodStrings)["en"]) {
  const [kind, cat] = scope.split(":");
  const kindLabel = kind === "medicine" ? m.medicine : m.consumable;
  if (!cat) return m.allOf.replace("{kind}", kindLabel);
  if (kind === "consumable") {
    const c = CONSUMABLES.find((x) => x.key === cat);
    return `${kindLabel} · ${c ? (lang === "ar" ? c.ar : c.en) : cat}`;
  }
  return `${kindLabel} · ${t.opts.category[cat as keyof typeof t.opts.category] ?? cat}`;
}

function MethodCard({ row, onChanged }: { row: MethodRecord; onChanged: () => void }) {
  const m = useS(methodStrings);
  const im = useS(impactStrings);
  const s = useS(adminStrings);
  const { t, lang } = useT();
  const fmt = useDate();
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const move = async (to: MethodStatus) => {
    setBusy(true);
    setErr(null);
    const r = await api(`/api/admin/methods/${encodeURIComponent(row.id)}`, { method: "PATCH", body: { to } });
    setBusy(false);
    if (r.ok) onChanged();
    else setErr(s.errors[(r.error ?? "server_error") as keyof typeof s.errors] ?? s.errors.server_error);
  };
  const tone = row.status === "approved" ? "bg-accent-soft text-accent" : row.status === "draft" ? "bg-assess-soft text-assess" : "bg-sunk text-ink-2";
  return (
    <li className="rounded-2xl border border-line bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] text-ink-3">{im.env.items[row.indicator as EnvKey].name}</p>
          <h3 className="mt-0.5 text-[17px] text-ink" dir="auto">
            {row.title}
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {row.sample && <span className="rounded bg-sunk px-1.5 text-[12px] text-ink-2">{m.demo}</span>}
          <span className={`rounded-full px-2.5 py-0.5 text-[13px] ${tone}`}>{m.status[row.status]}</span>
        </div>
      </div>
      <dl className="mt-4 grid gap-x-6 gap-y-2 text-[14px] sm:grid-cols-[auto_1fr]">
        <dt className="text-ink-3">{m.counts}</dt>
        <dd className="text-ink">{row.outcomes.map((o) => m.outcomes[o]).join(lang === "ar" ? "، " : ", ")}</dd>
        <dt className="text-ink-3">{m.factors}</dt>
        <dd className="text-ink">
          <ul className="space-y-0.5">
            {row.factors.map((f) => (
              <li key={f.scope}>
                {scopeLabel(f.scope, t, lang, m)}:{" "}
                <span className="tnum" dir="ltr">
                  {[f.perPack !== null && `${f.perPack} ${row.unit} ${m.perPack}`, f.perUnit !== null && `${f.perUnit} ${row.unit} ${m.perUnit}`].filter(Boolean).join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        </dd>
        <dt className="text-ink-3">{m.source}</dt>
        <dd className="text-ink-2" dir="auto">
          {row.sourceUrl ? (
            <a href={row.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
              {row.source}
            </a>
          ) : (
            row.source
          )}
        </dd>
        {row.notes && (
          <>
            <dt className="text-ink-3">{m.notes}</dt>
            <dd className="text-ink-2" dir="auto">
              {row.notes}
            </dd>
          </>
        )}
        {row.approvedAt && (
          <>
            <dt className="text-ink-3">{m.approvedAt}</dt>
            <dd className="text-ink-2">{fmt(row.approvedAt, true)}</dd>
          </>
        )}
      </dl>
      {err && (
        <div className="mt-3">
          <FormAlert>{err}</FormAlert>
        </div>
      )}
      {!row.sample && row.status !== "retired" && (
        <div className="mt-4 flex flex-wrap gap-2">
          {row.status === "draft" && (
            <Btn disabled={busy} onClick={() => move("approved")}>
              {m.approve}
            </Btn>
          )}
          <Btn variant="secondary" disabled={busy} onClick={() => move("retired")}>
            {m.retire}
          </Btn>
        </div>
      )}
    </li>
  );
}

function MethodForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const m = useS(methodStrings);
  const im = useS(impactStrings);
  const s = useS(adminStrings);
  const { t, lang } = useT();
  const [f, setF] = useState({ indicator: "waste_diverted" as EnvKey, title: "", unit: "kg", outcomes: ["recovered", "disposed"] as ("recovered" | "disposed")[], source: "", sourceUrl: "", notes: "" });
  const [factors, setFactors] = useState<FactorRow[]>([{ scope: "medicine", perPack: "", perUnit: "" }]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const scopes = ["medicine", "consumable", ...CATEGORIES.map((c) => `medicine:${c}`), ...CONSUMABLE_CATEGORIES.map((c) => `consumable:${c}`)];
  const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));
  const ready = f.title.trim().length >= 5 && f.source.trim().length >= 15 && f.outcomes.length > 0 && factors.some((x) => num(x.perPack) || num(x.perUnit));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const body = { ...f, factors: factors.filter((x) => num(x.perPack) || num(x.perUnit)).map((x) => ({ scope: x.scope, perPack: num(x.perPack), perUnit: num(x.perUnit) })) };
    const r = await api("/api/admin/methods", { body });
    setBusy(false);
    if (r.ok) onDone();
    else setErr(r.error === "validation" ? m.invalid : (s.errors[(r.error ?? "server_error") as keyof typeof s.errors] ?? s.errors.server_error));
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-2xl border border-line-2 bg-card p-5">
      <h3 className="text-[17px] text-ink">{m.add}</h3>
      <p className="text-[14px] leading-relaxed text-ink-3">{m.formLead}</p>
      <SelectInput label={m.indicator} value={f.indicator} onChange={(e) => setF({ ...f, indicator: e.target.value as EnvKey })}>
        {ENV_KEYS.map((k) => (
          <option key={k} value={k}>
            {im.env.items[k].name}
          </option>
        ))}
      </SelectInput>
      <div className="grid gap-5 sm:grid-cols-[1fr_160px]">
        <TextInput label={m.titleLabel} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={120} dir="auto" />
        <TextInput label={m.unit} hint={m.unitHint} value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} maxLength={20} dir="ltr" />
      </div>
      <fieldset>
        <legend className="mb-2 text-[15px] text-ink">{m.counts}</legend>
        <div className="flex flex-wrap gap-4">
          {(["recovered", "disposed"] as const).map((o) => (
            <label key={o} className="flex min-h-11 items-center gap-3 text-[15px] text-ink">
              <input
                type="checkbox"
                className="h-5 w-5 accent-[var(--color-accent)]"
                checked={f.outcomes.includes(o)}
                onChange={(e) => setF({ ...f, outcomes: e.target.checked ? [...f.outcomes, o] : f.outcomes.filter((x) => x !== o) })}
              />
              {m.outcomes[o]}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="mb-1 text-[15px] text-ink">{m.factors}</legend>
        <p className="text-[13px] text-ink-3">{m.factorsHint}</p>
        {factors.map((x, i) => (
          <div key={i} className="grid gap-3 rounded-xl border border-line p-3 sm:grid-cols-[1fr_130px_130px_auto] sm:items-end">
            <FieldRow id={`scope-${i}`} label={m.scope}>
              <select id={`scope-${i}`} className={inputCls} value={x.scope} onChange={(e) => setFactors(factors.map((y, j) => (j === i ? { ...y, scope: e.target.value, perUnit: e.target.value.startsWith("medicine") ? "" : y.perUnit } : y)))}>
                {scopes.map((sc) => (
                  <option key={sc} value={sc}>
                    {scopeLabel(sc, t, lang, m)}
                  </option>
                ))}
              </select>
            </FieldRow>
            <TextInput label={m.perPackLabel} inputMode="decimal" value={x.perPack} onChange={(e) => setFactors(factors.map((y, j) => (j === i ? { ...y, perPack: e.target.value } : y)))} dir="ltr" />
            <TextInput label={m.perUnitLabel} hint={x.scope.startsWith("medicine") ? m.medicineBoxes : undefined} disabled={x.scope.startsWith("medicine")} inputMode="decimal" value={x.scope.startsWith("medicine") ? "" : x.perUnit} onChange={(e) => setFactors(factors.map((y, j) => (j === i ? { ...y, perUnit: e.target.value } : y)))} dir="ltr" />
            {factors.length > 1 && (
              <Btn type="button" variant="quiet" onClick={() => setFactors(factors.filter((_, j) => j !== i))}>
                {m.removeFactor}
              </Btn>
            )}
          </div>
        ))}
        <Btn type="button" variant="secondary" onClick={() => setFactors([...factors, { scope: "consumable", perPack: "", perUnit: "" }])}>
          {m.addFactor}
        </Btn>
      </fieldset>
      <TextInput label={m.source} hint={m.sourceHint} value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} maxLength={400} dir="auto" />
      <TextInput label={m.sourceUrl} value={f.sourceUrl} onChange={(e) => setF({ ...f, sourceUrl: e.target.value })} maxLength={400} dir="ltr" type="url" placeholder="https://" />
      <FieldRow id="method-notes" label={m.notes}>
        <textarea id="method-notes" className={`${inputCls} h-20 py-3`} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} maxLength={800} dir="auto" />
      </FieldRow>
      {err && <FormAlert>{err}</FormAlert>}
      <div className="flex flex-wrap gap-3">
        <Btn type="submit" disabled={busy || !ready}>
          {m.save}
        </Btn>
        <Btn type="button" variant="secondary" onClick={onCancel}>
          {m.cancel}
        </Btn>
      </div>
    </form>
  );
}
