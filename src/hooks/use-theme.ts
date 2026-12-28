"use client";

import { useSyncExternalStore } from "react";
import { STORAGE_KEYS } from "@/constants/storage";
import { save } from "@/lib/storage";

export type Theme = "light" | "dark";

const CHANGED = "themechange";
const DARK = "(prefers-color-scheme: dark)";

export function currentTheme(): Theme {
  const chosen = document.documentElement.dataset.theme;
  if (chosen === "light" || chosen === "dark") return chosen;
  return window.matchMedia(DARK).matches ? "dark" : "light";
}

function onThemeChange(listener: () => void): () => void {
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
  save("localStorage", STORAGE_KEYS.theme, theme);
  if (!document.startViewTransition) return apply();
  root.dataset.switching = "theme";
  void document.startViewTransition(apply).finished.finally(() => delete root.dataset.switching);
}
