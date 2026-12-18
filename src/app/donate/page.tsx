import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { currentUser } from "@/lib/server/session";
import { DonateFlow } from "./donate-flow";

export const metadata: Metadata = { title: "Register items", robots: { index: false } };

export default async function Page() {
  await connection();
  if (!(await currentUser())) redirect("/signin?next=/donate");
  return <DonateFlow />;
}
