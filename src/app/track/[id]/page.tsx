import type { Metadata } from "next";
import { TrackRecord } from "../track-view";

export const metadata: Metadata = { title: "Record" };

export default async function Page({ params }: PageProps<"/track/[id]">) {
  const { id } = await params;
  return <TrackRecord id={decodeURIComponent(id).toUpperCase()} />;
}
