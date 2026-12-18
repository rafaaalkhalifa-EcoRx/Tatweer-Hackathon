import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { canView, getItemDetail } from "@/lib/server/items";
import { currentUser } from "@/lib/server/session";
import { PublicRecord, TrackSearch } from "../track-view";

export const metadata: Metadata = { title: "Track an item", robots: { index: false } };

export default async function Page({ params }: PageProps<"/track/[id]">) {
  await connection();
  const { id } = await params;
  const ref = decodeURIComponent(id).trim().toUpperCase();
  const d = /^ERX-[A-Z]{3}-[A-Z0-9]{6}$/.test(ref) ? await getItemDetail(ref) : null;
  if (d && d.item.userId === null) {
    const { item } = d;
    return <PublicRecord id={item.id} name={item.name} status={item.status} createdAt={item.createdAt} updatedAt={item.updatedAt} />;
  }
  if (d) {
    const user = await currentUser();
    if (user && canView(user, d.item)) redirect(`/items/${ref}`);
  }
  return <TrackSearch initial={ref} notFound />;
}
