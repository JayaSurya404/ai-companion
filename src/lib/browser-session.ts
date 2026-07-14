const SESSION_STORAGE_KEY = "ai-companion-session-id";

function createFallbackSessionId(): string {
  const randomPart = Math.random()
    .toString(36)
    .slice(2);

  const timestamp = Date.now().toString(36);

  return `session_${timestamp}_${randomPart}`;
}

export function getOrCreateBrowserSessionId(): string {
  if (typeof window === "undefined") {
    return "";
  }

  const existingSessionId = window.localStorage.getItem(
    SESSION_STORAGE_KEY,
  );

  if (existingSessionId) {
    return existingSessionId;
  }

  const newSessionId =
    typeof window.crypto?.randomUUID === "function"
      ? window.crypto.randomUUID()
      : createFallbackSessionId();

  window.localStorage.setItem(
    SESSION_STORAGE_KEY,
    newSessionId,
  );

  return newSessionId;
}