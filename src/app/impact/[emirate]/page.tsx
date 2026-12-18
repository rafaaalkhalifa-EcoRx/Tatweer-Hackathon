import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EMIRATES, type Emirate } from "@/lib/types";
import { ImpactView } from "../impact-view";

const fromSlug = (slug: string): Emirate | null => {
  const key = slug.toLowerCase().replace(/-/g, "_");
  return (EMIRATES as readonly string[]).includes(key) ? (key as Emirate) : null;
};

const NAMES: Record<Emirate, string> = {
  abu_dhabi: "Abu Dhabi",
  dubai: "Dubai",
  sharjah: "Sharjah",
  ajman: "Ajman",
  umm_al_quwain: "Umm Al Quwain",
  ras_al_khaimah: "Ras Al Khaimah",
  fujairah: "Fujairah",
};

export async function generateMetadata({ params }: PageProps<"/impact/[emirate]">): Promise<Metadata> {
  const e = fromSlug((await params).emirate);
  return { title: e ? `Impact in ${NAMES[e]}` : "Impact" };
}

export default async function Page({ params }: PageProps<"/impact/[emirate]">) {
  const e = fromSlug((await params).emirate);
  if (!e) notFound();
  return <ImpactView community={e} />;
}
