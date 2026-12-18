"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client/api";
import type { Status } from "@/lib/domain";
import { itemStrings } from "@/lib/strings/items";
import { partnerStrings } from "@/lib/strings/partner";
import { STATUS_SHORT } from "@/lib/strings/status";
import { useS, useT } from "./providers";
import { useSession } from "./session";
import { useDate } from "./status-chip";

interface N {
  id: number;
  itemId: string | null;
  itemName: string | null;
  kind: string;
  to: Status | null;
  note: string | null;
  read: boolean;
  createdAt: string;
}

export function NotificationBell() {
  const s = useS(itemStrings);
  const { lang } = useT();
  const fmt = useDate();
  const { user } = useSession();
  const ps = useS(partnerStrings);
  const name = (n: N) => n.itemName ?? n.itemId ?? "";
  const textFor = (n: N): string => {
    if (n.kind === "user_replied") return s.bell.replied.replace("{item}", name(n));
    if (n.kind === "referral_new" || n.kind === "referral_withdrawn" || n.kind === "partner_declined") return ps.bell[n.kind].replace("{item}", name(n));
    if (n.kind === "partner_decision") return ps.bell.partner_decision;
    if (n.kind === "partner_update") {
      const key = (n.note ?? "") as keyof typeof ps.bell.partner_update;
      return (ps.bell.partner_update[key] ?? ps.bell.partner_update.accepted).replace("{item}", name(n));
    }
    return s.bell.status.replace("{item}", name(n)).replace("{to}", n.to ? STATUS_SHORT[lang][n.to] : "");
  };
  // Partner notes carry a code before the colon; only the reason after it is for people.
  const noteFor = (n: N): string | null => {
    if (n.kind === "partner_update") return null;
    if (n.kind === "partner_decision") {
      const [code, ...rest] = (n.note ?? "").split(":");
      const label = ps.admin.status[code as keyof typeof ps.admin.status];
      return [label, rest.join(":").trim()].filter(Boolean).join(" · ") || null;
    }
    return n.note;
  };
  const linkFor = (n: N, role: string): string => {
    if (n.kind === "partner_decision") return "/partner";
    if (n.kind === "referral_new" || n.kind === "referral_withdrawn") return n.itemId ? `/partner/${n.itemId}` : "/partner";
    if (!n.itemId) return "/account";
    if (n.kind === "partner_declined" || n.kind === "user_replied") return `/admin?item=${n.itemId}`;
    return role === "admin" || role === "reviewer_demo" ? `/admin?item=${n.itemId}` : `/items/${n.itemId}`;
  };
  const [data, setData] = useState<{ items: N[]; unread: number } | null>(null);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const r = await api<{ items: N[]; unread: number }>("/api/notifications");
    if (r.ok && r.data) setData(r.data);
  }, []);

  useEffect(() => {
    if (!user) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const t = setInterval(() => document.visibilityState === "visible" && void load(), 60_000);
    return () => clearInterval(t);
  }, [user, load]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  if (!user) return null;
  const unread = data?.unread ?? 0;
  const label = unread ? `${s.bell.label}, ${s.bell.unread.replace("{n}", String(unread))}` : s.bell.label;

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          if (!open) void load();
        }}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={label}
        className="relative grid h-9 w-9 place-items-center rounded-lg text-ink-2 transition-colors duration-150 hover:bg-raised hover:text-ink"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute end-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-dispose px-1 text-[10px] leading-none text-white tabular-nums" aria-hidden>
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label={s.bell.label}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="absolute end-0 top-11 z-50 w-[min(92vw,380px)] overflow-hidden rounded-xl border border-line-2 bg-card shadow-[0_16px_40px_-16px_rgba(31,27,22,0.4)]"
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <p className="text-[15px] text-ink">{s.bell.label}</p>
              {unread > 0 && (
                <button
                  className="text-[13px] text-accent hover:underline"
                  onClick={async () => {
                    await api("/api/notifications", { body: { ids: "all" } });
                    void load();
                  }}
                >
                  {s.bell.markAll}
                </button>
              )}
            </div>
            <ul className="max-h-[60vh] overflow-y-auto">
              {!data?.items.length && <li className="px-4 py-6 text-[14px] text-ink-3">{s.bell.empty}</li>}
              {data?.items.map((n) => (
                <li key={n.id} className={n.read ? "" : "bg-accent-soft/50"}>
                  <Link
                    href={linkFor(n, user.role)}
                    onClick={() => {
                      setOpen(false);
                      if (!n.read) void api("/api/notifications", { body: { ids: [n.id] } }).then(load);
                    }}
                    className="block border-b border-line px-4 py-3 last:border-0 hover:bg-raised"
                  >
                    <p className="text-[14px] text-ink" dir="auto">
                      {textFor(n)}
                    </p>
                    {noteFor(n) && (
                      <p className="mt-0.5 line-clamp-2 text-[13px] text-ink-2" dir="auto">
                        {noteFor(n)}
                      </p>
                    )}
                    <p className="mt-0.5 text-[12px] text-ink-3">{fmt(n.createdAt, true)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
