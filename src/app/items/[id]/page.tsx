import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getItemFor } from "@/lib/server/items";
import { currentUser } from "@/lib/server/session";
import { ItemView } from "./item-view";

export const metadata: Metadata = { title: "Item", robots: { index: false } };

export default async function Page({ params }: PageProps<"/items/[id]">) {
  await connection();
  const { id } = await params;
  const ref = decodeURIComponent(id).toUpperCase();
  const user = await currentUser();
  if (!user) redirect(`/signin?next=/items/${encodeURIComponent(ref)}`);
  const detail = await getItemFor(user, ref);
  if (!detail) notFound();
  return <ItemView detail={detail} isOwner={detail.item.userId === user.id} />;
}
