"use client";

import { useEffect } from "react";
import { getAccessToken } from "@/lib/auth/session";

// Runs once inside the authenticated app layout. Exchanges the refresh
// cookie for an access token. Fails silently when logged out.
export default function SessionBootstrap() {
  useEffect(() => {
    getAccessToken().catch(() => {});
  }, []);

  return null;
}
