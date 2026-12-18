"use client";
import { useS } from "@/components/providers";
import { Page, PageHead } from "@/components/ui";
import { NOTICE } from "@/lib/strings/notice";
import { ELIGIBLE_MEANING } from "@/lib/strings/status";

export function NoticeView() {
  const n = useS(NOTICE);
  const e = useS(ELIGIBLE_MEANING as { en: string; ar: string });
  return (
    <Page>
      <PageHead title={n.title} />
      <div className="mt-8 max-w-2xl space-y-4 text-[17px] leading-relaxed text-ink-2">
        {n.paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <p>{e}</p>
        <p>
          <a href="mailto:ecorx23@gmail.com" className="text-accent underline underline-offset-4">
            {n.contact}
          </a>
        </p>
      </div>
    </Page>
  );
}
