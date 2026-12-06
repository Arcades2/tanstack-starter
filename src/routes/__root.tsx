import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { siteConfig } from "@/lib/site-config";
import { themeScript } from "@/lib/theme";
import { getLocale } from "@/paraglide/runtime";
import styles from "@/styles.css?url";
import { Toaster } from "@/ui/sonner";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: siteConfig.name },
    ],
    links: [{ rel: "stylesheet", href: styles }],
    // Sets the theme before the first paint.
    scripts: [{ children: themeScript }],
  }),
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: ReactNode }) {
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
