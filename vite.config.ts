import netlify from "@netlify/vite-plugin-tanstack-start";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  // Netlify sets CONTEXT during the build only: freeze it into the bundle so
  // src/platform/env.ts can read it at runtime.
  define: {
    "process.env.NETLIFY_CONTEXT": JSON.stringify(process.env.CONTEXT ?? ""),
  },
  plugins: [tanstackStart(), netlify(), viteReact()],
});
