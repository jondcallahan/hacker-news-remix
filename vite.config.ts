import { xeetBrowser } from "./scripts/xeet-browser";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [xeetBrowser(), tailwindcss(), reactRouter()],
  worker: { format: "es", plugins: () => [xeetBrowser()] },
  resolve: { alias: { "~": "/app" } },
});
