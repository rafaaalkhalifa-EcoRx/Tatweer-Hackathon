import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { labelDestination } from "@/lib/label-route";
import { getItemDetail } from "@/lib/server/items";
import { getReferralFor } from "@/lib/server/referrals";
import { currentUser } from "@/lib/server/session";
import { LabelNotice } from "./label-notice";

export const metadata: Metadata = { title: "EcoRx label", robots: { index: false } };

/** Where a scanned label lands: the right view for each person, and nothing about the item for anyone else. */
export default async function Page({ params }: PageProps<"/r/[ref]">) {
  await connection();
  const ref = (await params).ref.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 32);
  const user = await currentUser();
  if (!user) redirect(`/signin?next=/r/${ref}`);
  const d = await getItemDetail(ref);
  const dest = d
    ? labelDestination(ref, {
        signedIn: true,
        role: user.role,
        isOwner: d.item.userId === user.id,
        partnerHasReferral: user.role === "partner" && (await getReferralFor(user, ref)) !== null,
      })
    : null;
  if (dest && !(user.role === "reviewer_demo" && !d!.item.sample)) redirect(dest);
  return <LabelNotice />;
}
