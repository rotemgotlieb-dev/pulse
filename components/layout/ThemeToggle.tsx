"use client";

/**
 * ThemeToggle — homegrown light/dark flip per the preserve-homegrown-systems
 * standing rule (no next-themes).
 *
 * Writes:
 *   - `document.documentElement.dataset.theme`  ('light' or 'dark')
 *   - `localStorage.pulse_theme`                ('light' or 'dark')
 *
 * Reads localStorage on mount. The pre-hydration `<script>` block in
 * app/layout.tsx applies the persisted theme before React hydrates so
 * the first paint matches the user's last choice (no flash of wrong
 * theme on reload).
 *
 * Theme transition: the brief `.theme-transitioning` class on <html> for
 * 280 ms applies a universal `*` transition (background-color, color,
 * border-color) so mid-cascade theme flips don't cause paint glitches
 * per spec lock M3.
 */

import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

type Theme = "light" | "dark";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const stored = (typeof window !== "undefined"
      ? localStorage.getItem("pulse_theme")
      : null) as Theme | null;
    if (stored === "light" || stored === "dark") {
      setTheme(stored);
      document.documentElement.dataset.theme = stored;
    }
  }, []);

  const toggle = () => {
    const next: Theme = theme === "light" ? "dark" : "light";
    document.documentElement.classList.add("theme-transitioning");
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("pulse_theme", next);
    } catch {
      // ignore quota / privacy-mode write errors
    }
    setTheme(next);
    window.setTimeout(() => {
      document.documentElement.classList.remove("theme-transitioning");
    }, 280);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
      title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
      style={{
        width: 28,
        height: 28,
        borderRadius: 7,
        background: "transparent",
        border: 0,
        color: "var(--graphite)",
        display: "grid",
        placeItems: "center",
        cursor: "pointer",
      }}
    >
      {theme === "light" ? (
        <Moon size={16} strokeWidth={1.6} aria-hidden />
      ) : (
        <Sun size={16} strokeWidth={1.6} aria-hidden />
      )}
    </button>
  );
}
