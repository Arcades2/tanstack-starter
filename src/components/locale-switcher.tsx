import { LanguagesIcon } from "lucide-react";
import { formatLanguageName } from "@/lib/format";
import { m } from "@/paraglide/messages";
import { getLocale, isLocale, locales, setLocale } from "@/paraglide/runtime";
import { Button } from "@/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";

// Hidden while the app has a single locale.
export function LocaleSwitcher() {
  if (locales.length < 2) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label={m.ui_locale_label()}
            size="icon"
            variant="ghost"
          />
        }
      >
        <LanguagesIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <LocaleRadioGroup />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// The choice of locale, in any dropdown menu: the switcher's, and the user
// menu's. setLocale writes the cookie and reloads the page.
export function LocaleRadioGroup() {
  return (
    <DropdownMenuRadioGroup
      onValueChange={(value: string) => {
        if (isLocale(value)) {
          void setLocale(value);
        }
      }}
      value={getLocale()}
    >
      {locales.map((locale) => (
        <DropdownMenuRadioItem key={locale} lang={locale} value={locale}>
          {formatLanguageName(locale)}
        </DropdownMenuRadioItem>
      ))}
    </DropdownMenuRadioGroup>
  );
}
