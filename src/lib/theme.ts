import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark" | "system";

export type ResolvedTheme = Exclude<Theme, "system">;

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

const storageKey = "theme";

const darkQuery = "(prefers-color-scheme: dark)";

export const themeScript = `(${applyStoredTheme})(${JSON.stringify(storageKey)},${JSON.stringify(darkQuery)},${parseTheme},${resolveTheme},${applyTheme})`;

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(storageKey, theme);
  } catch {
    applyTheme(resolveTheme(theme, matchMedia(darkQuery).matches));
    return;
  }
  syncTheme();
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, readTheme, () => "system");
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
      return null;
    }
  })();
  apply(resolve(parse(stored), matchMedia(query).matches));
}

function readTheme(): Theme {
  try {
    return parseTheme(localStorage.getItem(storageKey));
  } catch {
    return "system";
  }
}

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

function onStorage(event: StorageEvent) {
  if (event.key === storageKey) {
    syncTheme();
  }
}

function syncTheme() {
  applyStoredTheme(storageKey, darkQuery, parseTheme, resolveTheme, applyTheme);
  for (const listener of listeners) {
    listener();
  }
}

const listeners = new Set<() => void>();

const media: { list: MediaQueryList | null } = { list: null };
