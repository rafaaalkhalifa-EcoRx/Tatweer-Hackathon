import type { Metadata } from "next";
import { NoticeView } from "./notice-view";

export const metadata: Metadata = { title: "Important Notice" };

export default function Page() {
  return <NoticeView />;
}
