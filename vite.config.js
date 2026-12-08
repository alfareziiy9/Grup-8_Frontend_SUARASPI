import fs from "fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const rootEntries = fs.readdirSync(process.cwd());
const resolvedPublicDir = rootEntries.includes("public")
  ? "public"
  : rootEntries.includes("Public")
    ? "Public"
    : "public";

export default defineConfig({
  publicDir: resolvedPublicDir,
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    open: false,
    proxy: {
      "/api": {
        target: "https://api.suaraspi.web.id",
        changeOrigin: true,
        secure: true
      }
    }
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom"],
          icons: ["lucide-react"]
        }
      }
    }
  }
});