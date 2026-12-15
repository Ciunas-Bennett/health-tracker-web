const SESSION_KEY = "session";

/** True when the record has the complete, usable shape of a session. */
function isValidSession(session) {
  return (
    session !== null &&
    typeof session === "object" &&
    typeof session.token === "string" &&
    session.token.length > 0 &&
    session.user !== null &&
    typeof session.user === "object" &&
    typeof session.user.id === "number" &&
    typeof session.user.name === "string" &&
    typeof session.user.email === "string"
  );
}

function clearPersistedSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // storage itself is unavailable - there is nothing to clear
  }
}

/**
 * Reads the persisted session as a single atomic record and validates its
 * shape. Storage access and parsing are exception-safe (blocked storage
 * yields the anonymous state instead of throwing), and a malformed or
 * incomplete record is discarded. Because the session is one record, a
 * cross-tab write is always seen whole - never as an intermediate
 * token-without-user state.
 */
export function readPersistedSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw === null) {
      return { token: null, user: null };
    }
    const session = JSON.parse(raw);
    if (isValidSession(session)) {
      return { token: session.token, user: session.user };
    }
    console.warn("Discarding an invalid persisted session");
    clearPersistedSession();
    return { token: null, user: null };
  } catch (error) {
    console.warn("Discarding an unreadable persisted session:", error);
    clearPersistedSession();
    return { token: null, user: null };
  }
}

/** Persists the session as one atomic record. */
export function writePersistedSession(token, user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ token, user }));
}

export { clearPersistedSession, SESSION_KEY as SESSION_STORAGE_KEY };
