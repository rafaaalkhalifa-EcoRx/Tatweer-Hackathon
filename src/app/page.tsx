import { Majra } from "@/components/majra";
import { Dhafra, FinalCta, Hero, HowItWorks, LiveStats, Pathways, Problem } from "@/components/home";

export default function Home() {
  return (
    <>
      <Hero />
      <Problem />
      <Dhafra />
      <HowItWorks />
      <Pathways />
      <LiveStats />
      <Majra />
      <FinalCta />
    </>
  );
}
