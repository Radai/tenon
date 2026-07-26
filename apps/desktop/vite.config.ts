import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],

  // Tauri expects a fixed port during dev
  server: {
    port: 1420,
    strictPort: true,
  },

  // Tauri uses a custom protocol for serving in production
  build: {
    target: "es2022",
    outDir: "dist",
  },

  optimizeDeps: {
    exclude: ["wa-sqlite"],
  },

  clearScreen: false,
});
