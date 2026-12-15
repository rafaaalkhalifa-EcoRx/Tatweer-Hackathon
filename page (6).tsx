import type { Metadata } from "next";
import { RegisterFlow } from "./register-flow";

export const metadata: Metadata = { title: "Register unused medicine" };

export default function Page() {
  return <RegisterFlow />;
}
