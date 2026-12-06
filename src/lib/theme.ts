import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark" | "system";

export type ResolvedTheme = Exclude<Theme, "system">;

const storageKey = "theme";

const darkQuery = "(prefers-color-scheme: dark)";

// parseTheme, resolveTheme, applyTheme and applyStoredTheme also run in the
// inline script, serialized with toString(): they reference nothing outside
// themselves.

export function parseTheme(value: string | null): Theme {
  return value === "light" || value === "dark" ? value : "system";
}

export function resolveTheme(
  theme: Theme,
  prefersDark: boolean,
): ResolvedTheme {
  if (theme !== "system") {
    return theme;
  }
  return prefersDark ? "dark" : "light";
}

function applyTheme(theme: ResolvedTheme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
}

function applyStoredTheme(
  key: string,
  query: string,
  parse: typeof parseTheme,
  resolve: typeof resolveTheme,
  apply: typeof applyTheme,
) {
  const stored = (() => {
    try {
      return localStorage.getItem(key);
    } catch {
      // Storage blocked (privacy settings): fall back to system.
      return null;
    }
  })();
  apply(resolve(parse(stored), matchMedia(query).matches));
}

// Runs in <head> before the first paint, so the page never flashes the wrong
// theme. The functions are passed as arguments, so minified names still match.
export const themeScript = `(${applyStoredTheme})(${JSON.stringify(storageKey)},${JSON.stringify(darkQuery)},${parseTheme},${resolveTheme},${applyTheme})`;

const listeners = new Set<() => void>();

function readTheme(): Theme {
  try {
    return parseTheme(localStorage.getItem(storageKey));
  } catch {
    return "system";
  }
}

function syncTheme() {
  applyStoredTheme(storageKey, darkQuery, parseTheme, resolveTheme, applyTheme);
  for (const listener of listeners) {
    listener();
  }
}

function onStorage(event: StorageEvent) {
  if (event.key === storageKey) {
    syncTheme();
  }
}

// One set of browser listeners for every subscriber: added with the first,
// removed with the last. Another tab changes the theme (storage), or the OS
// switches while on system (media).
// matchMedia returns a new list on each call: keep the one listened to.
const media: { list: MediaQueryList | null } = { list: null };

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    media.list = matchMedia(darkQuery);
    media.list.addEventListener("change", syncTheme);
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      media.list?.removeEventListener("change", syncTheme);
      media.list = null;
      window.removeEventListener("storage", onStorage);
    }
  };
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(storageKey, theme);
  } catch {
    // Storage blocked: the choice lasts until the page reloads.
    applyTheme(resolveTheme(theme, matchMedia(darkQuery).matches));
    return;
  }
  syncTheme();
}

// The server cannot read localStorage: it renders "system" and the client
// re-renders with the stored theme after hydration.
export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, readTheme, () => "system");
}
