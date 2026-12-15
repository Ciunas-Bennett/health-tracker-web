import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

// base matches the GitHub Pages project URL:
// https://ciunas-bennett.github.io/health-tracker-web/
export default defineConfig({
  plugins: [vue()],
  base: "/health-tracker-web/",
});
