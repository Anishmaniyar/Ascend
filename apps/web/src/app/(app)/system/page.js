"use client";

import { useEffect, useState } from "react";
import GoBack from "@/components/ui/GoBack";
import { getHealthReady, getHealthLive } from "@/lib/api/system";

export default function SystemPage() {
  const [live, setLive] = useState(null);
  const [ready, setReady] = useState(null);

  useEffect(() => {
    getHealthLive().then(setLive).catch(() => setLive({ status: "error" }));
    getHealthReady().then(setReady).catch(() => setReady({ status: "error" }));
  }, []);

  return (
    <div className="mx-auto w-full max-w-[var(--page-max-width)] px-6 py-10">
      <GoBack className="mb-6" />
      <h1 className="font-polysans text-heading-lg tracking-[-0.02em] text-graphite">System</h1>
      <pre className="mt-6 rounded bg-ash p-4 text-12">{JSON.stringify({ live, ready }, null, 2)}</pre>
    </div>
  );
}