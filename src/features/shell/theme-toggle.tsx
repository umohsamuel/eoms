"use client";

import { Moon, Sun } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { toggleTheme, useTheme } from "@/hooks/use-theme";

export function ThemeToggle() {
  const theme = useTheme();
  const Icon = theme === "dark" ? Sun : Moon;
  return (
    <IconButton
      label={theme === "dark" ? "Use light theme" : "Use dark theme"}
      onClick={toggleTheme}
    >
      <Icon key={theme} aria-hidden className="theme-icon size-5" />
    </IconButton>
  );
}
