import { apiFetch } from "@/lib/auth/session";

export const getHealth = async () => {
  const res = await fetch(
    (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1").replace(/\/api\/v1$/, "") + "/health",
  );
  return res.json();
};

export const getHealthLive = async () => {
  const base = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1").replace(/\/api\/v1$/, "");
  const res = await fetch(`${base}/health/live`);
  return res.json();
};

export const getHealthReady = async () => {
  const base = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1").replace(/\/api\/v1$/, "");
  const res = await fetch(`${base}/health/ready`);
  return res.json();
};