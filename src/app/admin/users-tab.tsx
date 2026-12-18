"use client";
import { useEffect, useState } from "react";
import { FormAlert } from "@/components/form";
import { useS } from "@/components/providers";
import { useDate } from "@/components/status-chip";
import { Btn } from "@/components/ui";
import { api } from "@/lib/client/api";
import { accountStrings } from "@/lib/strings/account";
import { adminStrings } from "@/lib/strings/admin";

interface U {
  id: string;
  fullName: string;
  email: string;
  userType: string;
  role: string;
  emailVerified: boolean;
  createdAt: string;
  items: number;
}

export function UsersTab() {
  const s = useS(adminStrings);
  const a = useS(accountStrings);
  const fmt = useDate();
  const [users, setUsers] = useState<U[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [link, setLink] = useState<{ url: string; email: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    void api<{ users: U[] }>("/api/admin/users").then((r) => (r.ok && r.data ? setUsers(r.data.users) : setErr(s.errors.server_error)));
  }, [s.errors.server_error]);

  if (err) return <FormAlert>{err}</FormAlert>;
  if (!users) return <p className="text-ink-2">{a.working}</p>;
  return (
    <div className="space-y-5">
      {link && (
        <FormAlert tone="info">
          <p>{s.users.resetMade.replace("{email}", link.email)}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="break-all rounded bg-card px-2 py-1 text-[13px]" dir="ltr">{link.url}</code>
            <Btn
              variant="secondary"
              className="h-8 px-3 text-[13px]"
              onClick={async () => {
                await navigator.clipboard.writeText(link.url).catch(() => {});
                setCopied(true);
              }}
            >
              {copied ? s.users.copied : s.users.copy}
            </Btn>
          </div>
        </FormAlert>
      )}
      <div className="overflow-x-auto rounded-2xl border border-line bg-card">
        <table className="w-full min-w-[760px] text-[14px]">
          <thead className="border-b border-line bg-raised/60 text-ink-3">
            <tr>
              {[s.users.name, s.users.email, s.users.type, s.users.items, s.users.joined, ""].map((h, i) => (
                <th key={i} scope="col" className="px-4 py-3 text-start font-normal">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3 text-ink" dir="auto">{u.fullName}</td>
                <td className="px-4 py-3 text-ink-2" dir="ltr">
                  {u.email} {u.emailVerified && <span className="ms-1 text-[12px] text-accent">✓ {s.users.verified}</span>}
                </td>
                <td className="px-4 py-3 text-ink-2">{a.userTypes[u.userType as keyof typeof a.userTypes] ?? u.userType}</td>
                <td className="px-4 py-3 tabular-nums text-ink-2">{u.items}</td>
                <td className="px-4 py-3 tabular-nums text-ink-2">{fmt(u.createdAt)}</td>
                <td className="px-4 py-3 text-end">
                  <Btn
                    variant="quiet"
                    className="h-8 px-3 text-[13px]"
                    onClick={async () => {
                      setCopied(false);
                      const r = await api<{ url: string; email: string }>(`/api/admin/users/${u.id}/reset-link`, { method: "POST", body: {} });
                      if (r.ok && r.data) setLink(r.data);
                      else setErr(s.errors.server_error);
                    }}
                  >
                    {s.users.reset}
                  </Btn>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
