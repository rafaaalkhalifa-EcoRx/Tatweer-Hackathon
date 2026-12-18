"use client";
import { motion } from "motion/react";

export function AuthShell({ title, lead, children, foot }: { title: string; lead?: string; children: React.ReactNode; foot?: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-[520px] px-6 pb-10 pt-12 sm:pt-16">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
        <h1 className="text-[30px] font-medium leading-tight text-ink sm:text-[36px]">{title}</h1>
        {lead && <p className="mt-2 text-[17px] leading-relaxed text-ink-2">{lead}</p>}
        <div className="mt-8 rounded-2xl border border-line bg-card p-6 sm:p-8">{children}</div>
        {foot && <div className="mt-6 text-center text-[15px] text-ink-2">{foot}</div>}
      </motion.div>
    </div>
  );
}

export const textLink = "text-accent underline decoration-accent/30 underline-offset-4 hover:decoration-accent";
