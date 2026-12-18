import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { siteUrl } from "@/lib/server/http";
import { getItemFor } from "@/lib/server/items";
import { currentUser } from "@/lib/server/session";
import { LabelView } from "./label-view";

export const metadata: Metadata = { title: "Item label", robots: { index: false } };

export default async function Page({ params }: PageProps<"/items/[id]/label">) {
  await connection();
  const { id } = await params;
  const ref = id.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 32);
  const user = await currentUser();
  if (!user) redirect(`/signin?next=/items/${ref}/label`);
  const d = await getItemFor(user, ref);
  if (!d) notFound();
  const { item } = d;
  // Only the reference and the product go on the label: it travels with the box.
  return (
    <LabelView
      label={{ id: item.id, name: item.name, strength: item.strength, quantity: item.quantity, unit: item.unit, expiry: item.expiry, sample: item.sample }}
      link={`${siteUrl()}/r/${item.id}`}
    />
  );
}
