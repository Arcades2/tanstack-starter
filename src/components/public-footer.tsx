import { siteConfig } from "@/lib/site-config";

export function PublicFooter() {
  return (
    <footer className="border-t">
      <div className="text-muted-foreground mx-auto max-w-5xl px-4 py-6 text-sm">
        © {new Date().getFullYear()} {siteConfig.name}
      </div>
    </footer>
  );
}
