"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Company preparation lives on /sheets (backed by the company sheets API).
// Keep this route as a redirect so old bookmarks still work.
export default function CompanyPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/sheets");
  }, [router]);

  return (
    <div className="mx-auto w-full max-w-[var(--page-max-width)] px-6 py-10">
      <p className="text-13 text-slate">Redirecting to company sheets…</p>
    </div>
  );
}
