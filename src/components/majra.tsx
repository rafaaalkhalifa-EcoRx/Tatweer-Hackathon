"use client";
import { useS } from "./providers";
import { Rise } from "./motion";

const s = {
  en: {
    kicker: "Recognition",
    logoAlt: "Majra – National CSR Fund logo",
    title: "Selected by Majra – UAE National CSR Fund",
    body: "EcoRx was selected by Majra for its impact-focused initiative supporting more responsible pharmaceutical resource management and exploring circular solutions that connect public health, community participation and environmental sustainability.",
  },
  ar: {
    kicker: "تقدير",
    logoAlt: "شعار «مجرى» – الصندوق الوطني للمسؤولية المجتمعية",
    title: "اختارها «مجرى» – الصندوق الوطني للمسؤولية المجتمعية",
    body: "اختار «مجرى» مبادرة EcoRx لتركيزها على الأثر ودعمها لإدارة أكثر مسؤولية للموارد الدوائية، واستكشافها حلولاً دائرية تربط بين الصحة العامة والمشاركة المجتمعية والاستدامة البيئية.",
  },
};

/** Recognition with the official Majra logo, shown unaltered on its own light background. */
export function Majra() {
  const t = useS(s);
  return (
    <section className="mx-auto max-w-[1200px] px-6 py-16 sm:py-20">
      <Rise className="grid gap-8 rounded-[20px] border border-line bg-card p-8 sm:p-10 md:grid-cols-[auto_1fr_1.4fr] md:items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/majra-logo.webp" alt={t.logoAlt} width={431} height={665} className="h-auto w-[120px] rounded-xl sm:w-[140px]" loading="lazy" />
        <div>
          <p className="text-[14px] text-ink-3">{t.kicker}</p>
          <h2 className="mt-2 text-[24px] font-medium leading-snug text-ink sm:text-[28px]">{t.title}</h2>
        </div>
        <p className="text-[16px] leading-relaxed text-ink-2">{t.body}</p>
      </Rise>
    </section>
  );
}
