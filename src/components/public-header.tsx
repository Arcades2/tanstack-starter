import { Link } from "@tanstack/react-router";
import { siteConfig } from "@/lib/site-config";
import { ThemeSwitcher } from "./theme-switcher";

export function PublicHeader() {
  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link className="font-semibold" to="/">
          {siteConfig.name}
        </Link>
        <ThemeSwitcher />
      </div>
    </header>
  );
}
