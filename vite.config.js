import fs from "fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Deteksi exact case folder public/ agar aman di Windows maupun Vercel (Linux case-sensitive)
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
    open: false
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
