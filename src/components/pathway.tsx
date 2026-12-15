"use client";
import type { Pathway } from "@/lib/types";
import { useT } from "./providers";

export const pathTone: Record<Pathway, { hex: string; badge: string; dot: string }> = {
  assessment: { hex: "#a8691a", badge: "bg-assess-soft text-assess", dot: "bg-assess" },
  recovery: { hex: "#1d5c3f", badge: "bg-recover-soft text-recover", dot: "bg-recover" },
  disposal: { hex: "#a8433a", badge: "bg-dispose-soft text-dispose", dot: "bg-dispose" },
};

export function PathBadge({ p, short = true }: { p: Pathway; short?: boolean }) {
  const { t } = useT();
  const label = short ? t.paths[`${p}Short` as const] : t.paths[p];
  return <span className={`inline-flex items-center rounded-md px-2.5 py-1 text-[13px] leading-none ${pathTone[p].badge}`}>{label}</span>;
}
