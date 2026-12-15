import axios from "axios";

// Axios client for the health-tracker-rest API.
// VITE_API_URL overrides the base URL (see .env.example); defaults to a
// locally running API on port 8080.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8080",
});

export default api;
