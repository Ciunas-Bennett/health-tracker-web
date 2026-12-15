import { defineStore } from "pinia";
import api from "../api";

/**
 * Reads the persisted user, recovering from malformed data: the auth store
 * is created on every route (App.vue setup), so a JSON.parse throw here
 * would break the whole app, including the login page. A corrupted session
 * is discarded and an anonymous state restored instead.
 */
function readPersistedUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch (error) {
    console.warn("Discarding malformed persisted user:", error);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    return null;
  }
}

/**
 * Authentication state: the JWT and the authenticated user, persisted in
 * localStorage so a page reload keeps the session.
 *
 * Session lifecycle guards:
 * - a session epoch stops a login that started before a logout from
 *   committing its session afterwards
 * - a storage listener keeps this tab's state in sync when another tab
 *   signs in or out
 */
export const useAuthStore = defineStore("auth", {
  state: () => ({
    token: localStorage.getItem("token") || null,
    user: readPersistedUser(),
    sessionEpoch: 0,
  }),
  getters: {
    isAuthenticated: (state) => state.token !== null,
  },
  actions: {
    async login(email, password) {
      const epochAtStart = this.sessionEpoch;
      const response = await api.post("/api/auth/login", { email, password });
      if (epochAtStart !== this.sessionEpoch) {
        // a logout happened while logging in - do not resurrect the session
        return;
      }
      this.setSession(response.data.token, response.data.user);
    },
    async register(name, email, password) {
      await api.post("/api/auth/register", { name, email, password });
      await this.login(email, password);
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
    /** Re-reads localStorage (called when another tab changed the session). */
    refreshFromStorage() {
      this.token = localStorage.getItem("token") || null;
      this.user = readPersistedUser();
    },
  },
});

// keep tabs in sync: another tab signing in or out updates this tab's state
window.addEventListener("storage", (event) => {
  if (event.key === "token" || event.key === "user") {
    useAuthStore().refreshFromStorage();
  }
});
