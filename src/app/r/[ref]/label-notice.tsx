"use client";
import Link from "next/link";
import { useS } from "@/components/providers";
import { Page, linkBtn } from "@/components/ui";
import { labelStrings } from "@/lib/strings/label";

export function LabelNotice() {
  const s = useS(labelStrings);
  return (
    <Page className="max-w-[640px]">
      <h1 className="text-[28px] text-ink">{s.scanned.title}</h1>
      <p className="mt-3 text-[16px] leading-relaxed text-ink-2">{s.scanned.lead}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/account" className={linkBtn.primary}>
          {s.scanned.account}
        </Link>
        <Link href="/" className={linkBtn.secondary}>
          {s.scanned.home}
        </Link>
      </div>
    </Page>
  );
}
