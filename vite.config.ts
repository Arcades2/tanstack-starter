import { paraglideVitePlugin } from "@inlang/paraglide-js";
import netlify from "@netlify/vite-plugin-tanstack-start";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  // Netlify sets CONTEXT, URL and DEPLOY_PRIME_URL during the build only:
  // freeze them into the bundle so src/platform/env.server.ts can read them
  // at runtime. SITE_URL is the primary domain in production, the deploy's
  // own URL on previews and branch deploys.
  define: {
    "process.env.NETLIFY_CONTEXT": JSON.stringify(process.env.CONTEXT ?? ""),
    "process.env.SITE_URL": JSON.stringify(
      (process.env.CONTEXT === "production"
        ? process.env.URL
        : process.env.DEPLOY_PRIME_URL) ?? "",
    ),
  },
  plugins: [
    // Compiles messages/*.json into src/paraglide, options in
    // project.inlang/paraglide.config.ts.
    paraglideVitePlugin({ project: "./project.inlang" }),
    tailwindcss(),
    tanstackStart(),
    // Locally the app uses the compose Postgres (NETLIFY_DB_URL), not the
    // plugin's PGlite emulator.
    netlify({ dev: { database: { enabled: false } } }),
    viteReact(),
  ],
});
