import axios from "axios";
import { clearPersistedSession, readPersistedSession } from "./session";

// Axios client for the health-tracker-rest API.
// VITE_API_URL overrides the base URL (see .env.example); defaults to a
// locally running API on port 8080.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8080",
});

// attach the bearer token of the current session to every request
// (exception-safe: blocked storage reads as no session)
api.interceptors.request.use((config) => {
  const { token } = readPersistedSession();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// A 401 ends the session - but only when it belongs to the current one:
// the response may be for a stale request sent before a re-login (its
// token differs from the current session), and auth endpoints legitimately
// return 401 for wrong credentials while signed in. Clearing the record
// and reloading lets the router guard bounce to the login page.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const currentToken = readPersistedSession().token;
    const failedRequestToken = error.config && error.config.headers && error.config.headers.Authorization;
    const failedWithCurrentToken =
      currentToken !== null && failedRequestToken === `Bearer ${currentToken}`;
    const isAuthEndpoint = error.config && String(error.config.url).includes("/api/auth/");
    if (error.response && error.response.status === 401 && failedWithCurrentToken && !isAuthEndpoint) {
      clearPersistedSession();
      window.location.reload();
    }
    return Promise.reject(error);
  }
);

export default api;
