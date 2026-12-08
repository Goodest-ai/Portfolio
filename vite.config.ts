import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // The 3D libraries change far less often than the site, so they get their own
        // long-lived chunk. Returning visitors keep it cached across deploys.
        manualChunks(id) {
          // Shared build helpers go with React, which the shell loads anyway.
          if (id.includes("vite/preload-helper") || id.includes("commonjsHelpers")) return "react";
          if (/node_modules\/(three|three-stdlib|@react-three|react-reconciler|its-fine|zustand|react-use-measure)\//.test(id)) return "three";
          if (id.includes("node_modules/gsap/")) return "gsap";
          // React stays out of the 3D chunk, or the page shell would have to preload three.js.
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return "react";
        },
      },
    },
    // three.js is loaded on demand by the opening scene and Room 9, never by the page shell.
    chunkSizeWarningLimit: 900,
  },
});
