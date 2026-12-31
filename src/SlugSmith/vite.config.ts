import { defineConfig } from "vite";
export default defineConfig({
  base: "/slug-smith/",
  worker: { format: "es" },
  optimizeDeps: { exclude: ["brotli-wasm"] },
});
