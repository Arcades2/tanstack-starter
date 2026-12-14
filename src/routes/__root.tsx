import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";
import { NotFoundView } from "@/components/error-view";
import { PublicLayout } from "@/components/public-layout";
import { siteConfig } from "@/lib/site-config";
import { themeScript } from "@/lib/theme";
import { m } from "@/paraglide/messages";
import { getLocale } from "@/paraglide/runtime";
import styles from "@/styles.css?url";
import { Toaster } from "@/ui/sonner";

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
}>()({
  // Each page route sets its own title with pageTitle(); this is the default.
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: siteConfig.name },
      { name: "description", content: m.ui_meta_description() },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: siteConfig.name },
      { property: "og:title", content: siteConfig.name },
      { property: "og:description", content: m.ui_meta_description() },
      // The --background of src/styles.css, light and dark.
      {
        name: "theme-color",
        media: "(prefers-color-scheme: light)",
        content: "#ffffff",
      },
      {
        name: "theme-color",
        media: "(prefers-color-scheme: dark)",
        content: "#0a0a0a",
      },
    ],
    links: [
      { rel: "stylesheet", href: styles },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
    ],
    // Sets the theme before the first paint.
    scripts: [{ children: themeScript }],
  }),
  shellComponent: RootDocument,
  // A URL that matches no route: no layout route rendered, so bring the
  // public one.
  notFoundComponent: RootNotFound,
});
type RootDocumentProps = { children: ReactNode };

function RootDocument({ children }: RootDocumentProps) {
  // Says the page is interactive: e2e tests wait for it before they type, as
  // hydration resets a field filled before it.
  useEffect(() => {
    document.documentElement.dataset.hydrated = "true";
  }, []);
  return (
    // The theme script changes <html>'s class and style before hydration.
    <html lang={getLocale()} suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Toaster />
        <Scripts />
      </body>
    </html>
  );
}

function RootNotFound() {
  return (
    <PublicLayout>
      <NotFoundView />
    </PublicLayout>
  );
}
