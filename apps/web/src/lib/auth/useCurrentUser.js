"use client";

import { useEffect, useState } from "react";
import { getProfile, getProfileStats } from "@/lib/api/profile";

// Shared current-user state for layout chrome (Sidebar, AppNavbar).
// Fetched once per page load, then served from the module cache so every
// mount doesn't refetch. Returns { user, streak, loading } where user is the
// Profile DTO (or null when unauthenticated / failed).
let cached = null;
let inflight = null;
// Mounted hooks subscribe here so a refresh pushes new data to the
// navbar/sidebar without a full page reload.
const listeners = new Set();

function load() {
  if (cached) return Promise.resolve(cached);
  if (!inflight) {
    inflight = Promise.all([
      getProfile().catch(() => null),
      getProfileStats().catch(() => null),
    ])
      .then(([profile, stats]) => {
        cached = {
          profile,
          // 0 when the user has never completed a session (never null).
          streak: stats?.currentStreak ?? 0,
        };
        return cached;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

// Drop the cache, refetch, and push the result to all mounted hooks
// (navbar/sidebar update live — no reload needed after a test).
export function refreshCurrentUser() {
  cached = null;
  return load().then((data) => {
    for (const fn of listeners) {
      try {
        fn(data);
      } catch {
        // ignore unmounted listeners
      }
    }
    return data;
  });
}

export function useCurrentUser() {
  const [state, setState] = useState(cached || { profile: null, streak: 0 });
  const [loading, setLoading] = useState(!cached);

  useEffect(() => {
    let cancelled = false;
    listeners.add(setState);
    load().then((data) => {
      if (!cancelled) {
        setState(data);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
      listeners.delete(setState);
    };
  }, []);

  return {
    user: state.profile,
    streak: state.streak,
    loading,
  };
}

// Display fallbacks while loading (never Anish's mock data).
export const ANONYMOUS = { displayName: "", initials: "?", email: "" };
