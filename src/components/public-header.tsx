import { Link } from "@tanstack/react-router";
import { siteConfig } from "@/lib/site-config";
import { m } from "@/paraglide/messages";
import { buttonVariants } from "@/ui/button";
import { LocaleSwitcher } from "./locale-switcher";
import { ThemeSwitcher } from "./theme-switcher";

export function PublicHeader() {
  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link className="font-semibold" to="/">
          {siteConfig.name}
        </Link>
        <div className="flex items-center gap-1">
          <LocaleSwitcher />
          <ThemeSwitcher />
          <Link className={buttonVariants({ variant: "ghost" })} to="/sign-in">
            {m.auth_sign_in_link()}
          </Link>
        </div>
      </div>
    </header>
  );
}
