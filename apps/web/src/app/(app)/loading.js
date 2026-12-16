import RadarSweep from "@/components/ui/RadarSweep";

export default function AppLoading() {
  return (
    <div className="boot-screen">
      <RadarSweep size={56} />
      <p>Loading…</p>
    </div>
  );
}
