import Hero from "@/components/marketing/editorial/Hero";
import { FeatureIntro, BentoGrid } from "@/components/marketing/editorial/Bento";
import { Showcase } from "@/components/marketing/editorial/Sections";

export default function LandingPage() {
  return (
    <>
      <Hero />
      <FeatureIntro />
      <BentoGrid />
      <Showcase />
    </>
  );
}
