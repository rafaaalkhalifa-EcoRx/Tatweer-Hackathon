import type { Metadata } from "next";
import { AdminView } from "./admin-view";

export const metadata: Metadata = { title: "Classification & traceability" };

export default function Page() {
  return <AdminView />;
}
