"use client";

import { useEffect, useState } from "react";
import GoBack from "@/components/ui/GoBack";
import { getCompanies, getCollections } from "@/lib/api/company";

export default function CompanyPage() {
  const [companies, setCompanies] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    getCompanies()
      .then(setCompanies)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div className="mx-auto w-full max-w-[var(--page-max-width)] px-6 py-10">
      <GoBack className="mb-6" />
      <h1 className="font-polysans text-heading-lg tracking-[-0.02em] text-graphite">Companies</h1>
      {error && <p className="mt-4 text-13 text-red-600">{error}</p>}
      <ul className="mt-6 space-y-2">
        {companies.map((c) => (
          <li key={c.id} className="text-13 text-graphite">{c.name}</li>
        ))}
      </ul>
    </div>
  );
}