import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

const CHANGED = "themechange";
const DARK = "(prefers-color-scheme: dark)";

/** The chosen theme or, until one is chosen, the device's. */
function currentTheme(): Theme {
  const chosen = document.documentElement.dataset.theme;
  if (chosen === "light" || chosen === "dark") return chosen;
  return window.matchMedia(DARK).matches ? "dark" : "light";
}

export function onThemeChange(listener: () => void): () => void {
  const media = window.matchMedia(DARK);
  media.addEventListener("change", listener);
  window.addEventListener(CHANGED, listener);
  return () => {
    media.removeEventListener("change", listener);
    window.removeEventListener(CHANGED, listener);
  };
}

export function useTheme(): Theme {
  return useSyncExternalStore(onThemeChange, currentTheme, () => "light");
}

export function toggleTheme(): void {
  const root = document.documentElement;
  const theme = currentTheme() === "dark" ? "light" : "dark";
  const apply = () => {
    root.dataset.theme = theme;
    window.dispatchEvent(new Event(CHANGED));
  };
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // Storage can be blocked. The choice then lasts until the page is reloaded.
  }
  if (!document.startViewTransition) return apply();
  root.dataset.switching = "theme";
  void document.startViewTransition(apply).finished.finally(() => delete root.dataset.switching);
}
