import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { currentUser } from "@/lib/server/session";
import { PartnerView } from "./partner-view";

export const metadata: Metadata = { title: "Partner portal", robots: { index: false } };

export default async function Page() {
  await connection();
  const user = await currentUser();
  if (!user) redirect("/signin?next=/partner");
  return (
    <Suspense>
      <PartnerView />
    </Suspense>
  );
}
