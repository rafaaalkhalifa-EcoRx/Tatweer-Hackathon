import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { currentUser } from "@/lib/server/session";
import { AdminView } from "./admin-view";
import { NoAccess } from "./no-access";

export const metadata: Metadata = { title: "Review dashboard", robots: { index: false } };

export default async function Page() {
  await connection();
  const user = await currentUser();
  if (!user) redirect("/signin?next=/admin");
  if (user.role !== "admin" && user.role !== "reviewer_demo") return <NoAccess />;
  return (
    <Suspense>
      <AdminView role={user.role} />
    </Suspense>
  );
}
