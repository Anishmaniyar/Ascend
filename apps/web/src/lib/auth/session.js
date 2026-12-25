// Application session handling for the email/password auth flow.
//
// The short-lived access token lives ONLY in memory here. The refresh token
// is stored in an httpOnly cookie by the backend.

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

let accessToken = null;
let refreshInFlight = null;

export function setAccessToken(token) {
  accessToken = token || null;
}

export function clearAccessToken() {
  accessToken = null;
}

async function requestRefresh() {
  const res = await fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error("No active session");
  }

  const body = await res.json();
  accessToken = body.data.accessToken;
  return accessToken;
}

export function getAccessToken() {
  if (accessToken) return Promise.resolve(accessToken);
  if (!refreshInFlight) {
    refreshInFlight = requestRefresh().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

export async function apiFetch(path, options = {}) {
  const token = await getAccessToken();

  let res = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });

  if (res.status === 401) {
    accessToken = null;
    const retryToken = await getAccessToken();
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
        Authorization: `Bearer ${retryToken}`,
      },
    });
  }

  return res;
}

export async function loginRequest(email, password) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = body.errors?.[0]?.message || body.message || "Login failed";
    throw new Error(detail);
  }

  setAccessToken(body.data.accessToken);
  return body.data;
}

export async function registerRequest(name, email, password) {
  const res = await fetch(`${API_URL}/auth/register`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = body.errors?.[0]?.message || body.message || "Registration failed";
    throw new Error(detail);
  }

  return body.data;
}

export async function logout() {
  accessToken = null;
  await fetch(`${API_URL}/auth/logout`, {
    method: "POST",
    credentials: "include",
  });
}