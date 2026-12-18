import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { currentUser } from "@/lib/server/session";
import { Suspense } from "react";
import { SigninForm } from "./signin-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function Page() {
  await connection();
  if (await currentUser()) redirect("/account");
  return (
    <Suspense>
      <SigninForm />
    </Suspense>
  );
}
