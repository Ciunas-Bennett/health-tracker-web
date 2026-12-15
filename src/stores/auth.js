import { defineStore } from "pinia";
import api from "../api";

/**
 * Authentication state: the JWT and the authenticated user, persisted in
 * localStorage so a page reload keeps the session.
 */
export const useAuthStore = defineStore("auth", {
  state: () => ({
    token: localStorage.getItem("token") || null,
    user: JSON.parse(localStorage.getItem("user") || "null"),
  }),
  getters: {
    isAuthenticated: (state) => state.token !== null,
  },
  actions: {
    async login(email, password) {
      const response = await api.post("/api/auth/login", { email, password });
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
    logout() {
      // JWTs are stateless; logging out means discarding the token locally
      this.token = null;
      this.user = null;
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    },
  },
});
