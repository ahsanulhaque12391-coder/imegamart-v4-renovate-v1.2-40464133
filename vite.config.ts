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
    // Increase chunk warning limit
    chunkSizeWarningLimit: 600,
    // Enable CSS code splitting
    cssCodeSplit: true,
    // Minify with esbuild (fastest)
    minify: 'esbuild',
    // Target modern browsers for smaller output
    target: 'es2020',
    rollupOptions: {
      output: {
        // Smart chunking: split vendor libs for better caching
        manualChunks(id) {
          if (id.includes('node_modules')) {
            // React core — cached long-term
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router')) {
              return 'react-vendor';
            }
            // UI libs
            if (id.includes('@radix-ui') || id.includes('lucide-react')) {
              return 'ui-vendor';
            }
            // Animation
            if (id.includes('framer-motion')) {
              return 'animation';
            }
            // Charts (admin only)
            if (id.includes('recharts') || id.includes('d3')) {
              return 'charts';
            }
            // Everything else
            return 'vendor';
          }
        },
      },
    },
  },
}));
