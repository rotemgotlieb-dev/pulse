"use client";

/**
 * KeyboardHintPill — bottom-right `?` hint that surfaces the keyboard
 * shortcut surface for first-time users. Fades out 4 s after first
 * paint, or immediately on the first keypress (whichever comes first).
 *
 * Persistence: writes `pulse_kb_pill_dismissed` to localStorage after
 * the first hide so it never reappears for a returning visitor.
 *
 * Lives in the app's overall fixed-positioned overlay stack. The pill
 * itself is a button — clicking it opens the help overlay so users who
 * spot it can act on it.
 */

import { useEffect, useState } from "react";
import { Keyboard } from "lucide-react";

type Props = {
  onClick: () => void;
};

const DISMISS_KEY = "pulse_kb_pill_dismissed";
const AUTO_HIDE_MS = 4000;

export function KeyboardHintPill({ onClick }: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Skip entirely if user has seen it before.
    try {
      if (localStorage.getItem(DISMISS_KEY) === "1") return;
    } catch {
      // localStorage unavailable (private mode etc.) — fall through and show.
    }

    setVisible(true);

    const dismiss = () => {
      setVisible(false);
      try {
        localStorage.setItem(DISMISS_KEY, "1");
      } catch {
        // ignore quota / privacy-mode write errors
      }
    };

    const timeoutId = window.setTimeout(dismiss, AUTO_HIDE_MS);
    const onKey = () => dismiss();
    window.addEventListener("keydown", onKey, { once: true });

    return () => {
      window.clearTimeout(timeoutId);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Show keyboard shortcuts"
      style={{
        position: "fixed",
        bottom: 20,
        right: 24,
        zIndex: 40,
        display: "flex",
        alignItems: "center",
        gap: 8,
        background: "var(--cream)",
        color: "var(--ink)",
        border: "1px solid var(--warm-gray-100)",
        borderRadius: 999,
        padding: "8px 14px 8px 12px",
        boxShadow: "var(--shadow-card)",
        fontFamily: "var(--font-mono-display)",
        fontSize: 12,
        letterSpacing: "0.01em",
        cursor: "pointer",
        animation: "paper-rise 280ms var(--ease-base)",
      }}
    >
      <Keyboard size={14} strokeWidth={1.7} aria-hidden />
      <span>Press</span>
      <kbd
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          padding: "1px 6px",
          borderRadius: 5,
          background: "var(--warm-gray-50)",
          color: "var(--ink)",
          border: "1px solid var(--warm-gray-100)",
        }}
      >
        ?
      </kbd>
      <span>for shortcuts</span>
    </button>
  );
}
