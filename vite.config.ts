import { paraglideVitePlugin } from "@inlang/paraglide-js";
import netlify from "@netlify/vite-plugin-tanstack-start";
import { sentryTanstackStart } from "@sentry/tanstackstart-react/vite";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  // Netlify sets CONTEXT, URL and DEPLOY_PRIME_URL during the build only:
  // freeze them into the bundle so src/platform/env.server.ts can read them
  // at runtime. SITE_URL is the primary domain in production, the deploy's
  // own URL on previews and branch deploys. The browser has no environment:
  // import.meta.env carries what src/client.tsx reads.
  define: {
    "process.env.NETLIFY_CONTEXT": JSON.stringify(process.env.CONTEXT ?? ""),
    "process.env.SITE_URL": JSON.stringify(
      (process.env.CONTEXT === "production"
        ? process.env.URL
        : process.env.DEPLOY_PRIME_URL) ?? "",
    ),
    "import.meta.env.NETLIFY_CONTEXT": JSON.stringify(
      process.env.CONTEXT ?? "",
    ),
    "import.meta.env.SENTRY_DSN": JSON.stringify(process.env.SENTRY_DSN ?? ""),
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
    process.env.SENTRY_AUTH_TOKEN
      ? sentryTanstackStart({
          autoInstrument: false,
          buildTimeInstrumentation: false,
          telemetry: false,
        })
      : [],
  ],
});
