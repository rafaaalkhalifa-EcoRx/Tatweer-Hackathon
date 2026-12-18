"use client";
import { useState } from "react";
import { FormAlert } from "@/components/form";
import { useS } from "@/components/providers";
import { Btn, inputCls, linkBtn } from "@/components/ui";
import { api } from "@/lib/client/api";
import type { Role } from "@/lib/domain";
import { adminStrings } from "@/lib/strings/admin";

export function ReportsTab({ role }: { role: Role }) {
  const s = useS(adminStrings);
  const [demo, setDemo] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="max-w-2xl space-y-8">
      <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
        <p className="text-[14px] leading-relaxed text-ink-2">{s.reports.exportHint}</p>
        <label className="mt-4 flex items-center gap-2 text-[14px] text-ink">
          <input type="checkbox" className="h-4 w-4 accent-[var(--color-accent)]" checked={demo} onChange={(e) => setDemo(e.target.checked)} />
          {s.reports.exportDemo}
        </label>
        <a href={`/api/admin/export${demo ? "?demo=1" : ""}`} className={`${linkBtn.primary} mt-4`} download>
          {s.reports.export}
        </a>
      </section>
      {role === "admin" && (
        <section className="rounded-2xl border border-dispose/30 bg-card p-5 sm:p-6">
          <h2 className="text-[17px] text-ink">{s.reports.clearTitle}</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{s.reports.clearHint}</p>
          {msg && <div className="mt-4"><FormAlert tone={msg.tone}>{msg.text}</FormAlert></div>}
          <div className="mt-4 flex flex-wrap gap-3">
            <input aria-label="CLEAR" className={`${inputCls} h-11 max-w-[180px]`} value={confirm} onChange={(e) => setConfirm(e.target.value)} dir="ltr" />
            <Btn
              className="bg-dispose hover:bg-dispose/90"
              disabled={confirm !== "CLEAR" || busy}
              onClick={async () => {
                setBusy(true);
                const r = await api<{ users: number; items: number }>("/api/admin/clear-test-data", { body: { confirm } });
                setBusy(false);
                setConfirm("");
                if (r.ok && r.data) {
                  setMsg({ tone: "ok", text: s.reports.cleared.replace("{users}", String(r.data.users)).replace("{items}", String(r.data.items)) });
                  window.dispatchEvent(new Event("erx:admin-changed"));
                } else setMsg({ tone: "error", text: r.error === "clear_disabled" ? s.reports.clearDisabled : s.errors.server_error });
              }}
            >
              {s.reports.clearAction}
            </Btn>
          </div>
        </section>
      )}
    </div>
  );
}
