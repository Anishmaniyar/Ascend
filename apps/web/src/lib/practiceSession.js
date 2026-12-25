// Practice session helpers used by the live app.
// Session state is persisted in localStorage so an in-progress session can be
// restored after a reload.

const SESSION_KEY_PREFIX = "lap_practice_session_";

export function saveSessionState(sessionId, state) {
  try {
    const key = SESSION_KEY_PREFIX + sessionId;
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    // localStorage might be full or unavailable — silently ignore
  }
}

export function loadSessionState(sessionId) {
  try {
    const key = SESSION_KEY_PREFIX + sessionId;
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearSessionState(sessionId) {
  try {
    localStorage.removeItem(SESSION_KEY_PREFIX + sessionId);
  } catch {
    // ignore
  }
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
