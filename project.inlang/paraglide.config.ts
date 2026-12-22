import { defineConfig } from "@inlang/paraglide-js";

// Shared by the Vite plugin (dev, build) and `paraglide-js compile`
// (typecheck, tests).
export default defineConfig({
  outdir: "./src/paraglide",
  // The locale lives in a cookie, never in the URL; a first visit follows
  // the browser's Accept-Language.
  strategy: ["cookie", "preferredLanguage", "baseLocale"],
  // Physical files with their .d.ts, so tsc and Vitest read them without Vite.
  outputStructure: "message-modules",
  emitTsDeclarations: true,
  cookieSameSite: "lax",
});
