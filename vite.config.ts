import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

export default defineConfig(({ mode }) => ({
  // Use absolute asset paths so deep-route refresh works on cPanel/root hosting
  base: "/",
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    // Keep warning signal for oversized chunks
    chunkSizeWarningLimit: 600,
    // Enable CSS code splitting
    cssCodeSplit: true,
    // Avoid aggressive minification/chunk transforms that can trigger TDZ errors on some hosts
    minify: false,
    // Target modern browsers for smaller output while keeping compatibility
    target: 'es2020',
  },
}));
