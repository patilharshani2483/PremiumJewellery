import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const api = process.env.VITE_API_TARGET ?? "http://localhost:5000";

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { "/api": api, "/sitemap.xml": api, "/robots.txt": api } },
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 1100,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (!id.includes("node_modules")) return undefined;
          if (/[\\/](three|three-mesh-bvh|three-stdlib|@react-three|camera-controls|troika)/.test(id)) return "three";
          if (/[\\/](gsap|framer-motion|motion-dom|motion-utils)[\\/]/.test(id)) return "motion";
          if (/[\\/](react|react-dom|react-router|react-router-dom|scheduler|@tanstack|zustand)[\\/]/.test(id)) return "react";
          return undefined;
        },
      },
    },
  },
});
