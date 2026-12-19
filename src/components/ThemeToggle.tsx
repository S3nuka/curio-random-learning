"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export function ThemeToggle() {
  const { theme, toggleTheme, mounted } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      className="p-2 rounded-lg text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors duration-200 flex items-center justify-center cursor-pointer"
    >
      {mounted && theme === "dark" ? (
        <Sun className="w-[18px] h-[18px]" strokeWidth={1.75} />
      ) : (
        <Moon className="w-[18px] h-[18px]" strokeWidth={1.75} />
      )}
    </button>
  );
}
