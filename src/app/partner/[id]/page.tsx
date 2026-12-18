import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { currentUser } from "@/lib/server/session";
import { ReferralView } from "./referral-view";

export const metadata: Metadata = { title: "Referral", robots: { index: false } };

export default async function Page({ params }: PageProps<"/partner/[id]">) {
  await connection();
  const { id } = await params;
  const ref = id.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 32);
  const user = await currentUser();
  if (!user) redirect(`/signin?next=/partner/${ref}`);
  return <ReferralView id={ref} />;
}
