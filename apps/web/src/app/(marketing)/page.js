import Hero from "@/components/landing/Hero";
import HowItWorks from "@/components/landing/HowItWorks";
import FeatureGroups from "@/components/landing/FeatureGroups";
import NetworkBoard from "@/components/landing/NetworkBoard";
import CtaPanel from "@/components/landing/CtaPanel";

export default function LandingPage() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <FeatureGroups />
      <NetworkBoard />
      <CtaPanel />
    </>
  );
}
