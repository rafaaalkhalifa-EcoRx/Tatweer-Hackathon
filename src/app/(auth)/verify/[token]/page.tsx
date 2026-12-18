import type { Metadata } from "next";
import { VerifyView } from "./verify-view";

export const metadata: Metadata = { title: "Confirm email", robots: { index: false }, referrer: "no-referrer" };

export default async function Page({ params }: PageProps<"/verify/[token]">) {
  const { token } = await params;
  return <VerifyView token={token} />;
}
