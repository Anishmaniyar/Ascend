"use client";

import { useEffect, useState } from "react";
import GoBack from "@/components/ui/GoBack";
import { getTopics } from "@/lib/api/topics";

export default function AdminPage() {
  const [topics, setTopics] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    getTopics()
      .then(setTopics)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div className="mx-auto w-full max-w-[var(--page-max-width)] px-6 py-10">
      <GoBack className="mb-6" />
      <h1 className="font-polysans text-heading-lg tracking-[-0.02em] text-graphite">Admin</h1>
      <p className="mt-2 text-15 text-steel">Backend admin endpoints are wired via lib/api/admin.js.</p>
      {error && <p className="mt-4 text-13 text-red-600">{error}</p>}
      <ul className="mt-6 space-y-2">
        {topics.map((t) => (
          <li key={t.id} className="text-13 text-graphite">{t.title}</li>
        ))}
      </ul>
    </div>
  );
}