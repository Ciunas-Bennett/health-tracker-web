import { defineStore } from "pinia";
import api from "../api";

/**
 * Reads the complete persisted session and validates it as a whole. The auth
 * store is created on every route (App.vue setup), so a JSON.parse throw
 * here would break the whole app, including the login page. A corrupted or
 * half-present session is discarded, restoring the anonymous state; valid
 * sessions are preserved unchanged.
 */
function readPersistedSession() {
  const token = localStorage.getItem("token");
  try {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    if ((token === null) !== (user === null)) {
      // half a session is no session
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      return { token: null, user: null };
    }
    return { token, user };
  } catch (error) {
    console.warn("Discarding malformed persisted session:", error);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    return { token: null, user: null };
  }
}

/**
 * Authentication state: the JWT and the authenticated user, persisted in
 * localStorage so a page reload keeps the session.
 *
 * Session lifecycle guards:
 * - a session epoch stops authentication that started before a logout (or
 *   before another tab replaced the session) from committing its session
 *   afterwards; register captures the epoch before its request so a logout
 *   during registration also invalidates the automatic login that follows
 * - a storage listener keeps this tab's state in sync when another tab
 *   signs in or out, and advances the epoch on any such change
 */
export const useAuthStore = defineStore("auth", {
  state: () => ({
    ...readPersistedSession(),
    sessionEpoch: 0,
  }),
  getters: {
    isAuthenticated: (state) => state.token !== null,
  },
  actions: {
    async login(email, password, epochAtStart = this.sessionEpoch) {
      const response = await api.post("/api/auth/login", { email, password });
      if (epochAtStart !== this.sessionEpoch) {
        // a logout or session replacement happened while logging in -
        // do not commit a session the user has since cancelled or replaced
        return;
      }
      this.setSession(response.data.token, response.data.user);
    },
    async register(name, email, password) {
      // capture the generation before the request: a logout during
      // registration must also invalidate the automatic login that follows
      const epochAtStart = this.sessionEpoch;
      await api.post("/api/auth/register", { name, email, password });
      await this.login(email, password, epochAtStart);
    },
    setSession(token, user) {
      this.token = token;
      this.user = user;
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));
    },
    /** Updates the persisted profile after a successful account edit. */
    updateUser(user) {
      this.user = user;
      localStorage.setItem("user", JSON.stringify(user));
    },
    logout() {
      this.sessionEpoch += 1;
      this.token = null;
      this.user = null;
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    },
    /**
     * Re-reads localStorage (called when another tab changed the session).
     * Any change advances the epoch, so authentication pending in this tab
     * cannot overwrite the session the other tab established.
     */
    refreshFromStorage() {
      const session = readPersistedSession();
      if (session.token !== this.token) {
        this.sessionEpoch += 1;
      }
      this.token = session.token;
      this.user = session.user;
    },
  },
});

// keep tabs in sync: another tab signing in or out updates this tab's state
window.addEventListener("storage", (event) => {
  if (event.key === "token" || event.key === "user") {
    useAuthStore().refreshFromStorage();
  }
});
