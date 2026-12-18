import type { Metadata } from "next";
import { ImpactView } from "./impact-view";

export const metadata: Metadata = { title: "Environmental impact dashboard" };

export default function Page() {
  return <ImpactView />;
}
