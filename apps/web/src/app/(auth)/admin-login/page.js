"use client";

import { useEffect } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

export default function AdminLoginPage() {
  useEffect(() => {
    window.location.href = `${API_URL.replace(/\/api\/v1$/, "")}/api/v1/auth/google`;
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas">
      <p className="text-13 text-steel">Redirecting to Google sign-in…</p>
    </div>
  );
}