"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AuthShell } from "../../auth-shell";
import { FormAlert } from "@/components/form";
import { useS } from "@/components/providers";
import { useSession } from "@/components/session";
import { linkBtn } from "@/components/ui";
import { api } from "@/lib/client/api";
import { accountStrings } from "@/lib/strings/account";

/** Confirms on page load via POST, so link scanners that only GET the page do not use up the token. */
export function VerifyView({ token }: { token: string }) {
  const s = useS(accountStrings);
  const { refresh } = useSession();
  const [state, setState] = useState<"working" | "ok" | "bad">("working");
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    void api<{ ok: boolean }>("/api/auth/verify", { body: { token } }).then(async (r) => {
      setState(r.ok && r.data?.ok ? "ok" : "bad");
      await refresh();
    });
  }, [token, refresh]);
  return (
    <AuthShell title={s.verify.title}>
      <div className="space-y-5">
        {state === "working" && <p className="text-ink-2">{s.working}</p>}
        {state === "ok" && <FormAlert tone="ok">{s.verify.ok}</FormAlert>}
        {state === "bad" && <FormAlert>{s.verify.bad}</FormAlert>}
        {state !== "working" && (
          <Link href="/account" className={`${linkBtn.primary} w-full`}>
            {s.account.title}
          </Link>
        )}
      </div>
    </AuthShell>
  );
}
