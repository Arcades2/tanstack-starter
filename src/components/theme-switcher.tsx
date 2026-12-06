import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { parseTheme, setTheme, useTheme } from "@/lib/theme";
import { m } from "@/paraglide/messages";
import { Button } from "@/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";

export function ThemeSwitcher() {
  const theme = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button aria-label={m.ui_theme_label()} size="icon" variant="ghost" />
        }
      >
        <SunIcon className="dark:hidden" />
        <MoonIcon className="hidden dark:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup
          onValueChange={(value: string) => setTheme(parseTheme(value))}
          value={theme}
        >
          <DropdownMenuRadioItem value="light">
            <SunIcon />
            {m.ui_theme_light()}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">
            <MoonIcon />
            {m.ui_theme_dark()}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">
            <MonitorIcon />
            {m.ui_theme_system()}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
