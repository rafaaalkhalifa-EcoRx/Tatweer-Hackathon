import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { currentUser } from "@/lib/server/session";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Create account", robots: { index: false } };

export default async function Page() {
  await connection();
  if (await currentUser()) redirect("/account");
  return <SignupForm />;
}
