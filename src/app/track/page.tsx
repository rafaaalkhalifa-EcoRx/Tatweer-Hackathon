import type { Metadata } from "next";
import { TrackSearch } from "./track-view";

export const metadata: Metadata = { title: "Track a record" };

export default function Page() {
  return <TrackSearch />;
}
