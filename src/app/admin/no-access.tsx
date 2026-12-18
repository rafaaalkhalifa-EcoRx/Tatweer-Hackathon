"use client";
import Link from "next/link";
import { useS } from "@/components/providers";
import { Page, PageHead, linkBtn } from "@/components/ui";

const s = {
  en: { title: "Reviewers only", lead: "This area is for the EcoRx review team. Your account can register items and follow them.", back: "Go to my account" },
  ar: { title: "للمراجعين فقط", lead: "هذه المساحة مخصّصة لفريق المراجعة في EcoRx. يمكنك من حسابك تسجيل الأغراض ومتابعتها.", back: "الذهاب إلى حسابي" },
};

export function NoAccess() {
  const t = useS(s);
  return (
    <Page>
      <PageHead title={t.title} lead={t.lead} />
      <Link href="/account" className={`${linkBtn.primary} mt-8`}>
        {t.back}
      </Link>
    </Page>
  );
}
