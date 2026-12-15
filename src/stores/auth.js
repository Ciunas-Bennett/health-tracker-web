import { defineStore } from "pinia";
import api from "../api";
import {
  SESSION_STORAGE_KEY,
  clearPersistedSession,
  readPersistedSession,
  writePersistedSession,
} from "../session";

/**
 * Authentication state, backed by a single atomic persisted record (see
 * session.js).
 *
 * Session lifecycle guards:
 * - a session epoch invalidates authentication that started before a logout,
 *   a session replacement, or another committed login in this tab
 * - register captures the epoch before its request, so a logout during
 *   registration also invalidates the automatic login that follows
 * - a storage listener keeps this tab's state in sync when another tab
 *   changes the session, and advances the epoch on any such change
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
        // a logout, a replacement, or a newer login happened while this
        // request was in flight - do not commit the older session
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
      // a committed session supersedes any earlier in-flight authentication
      this.sessionEpoch += 1;
      this.token = token;
      this.user = user;
      writePersistedSession(token, user);
    },
    /** Updates the persisted profile after a successful account edit. */
    updateUser(user) {
      this.user = user;
      writePersistedSession(this.token, user);
    },
    logout() {
      this.sessionEpoch += 1;
      this.token = null;
      this.user = null;
      clearPersistedSession();
    },
    /**
     * Re-reads the persisted record (called when another tab changed the
     * session). Any change advances the epoch, so authentication pending
     * in this tab cannot overwrite the session the other tab established.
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
  if (event.key === SESSION_STORAGE_KEY) {
    useAuthStore().refreshFromStorage();
  }
});
