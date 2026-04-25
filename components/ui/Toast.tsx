"use client";

/**
 * Toast — bottom-right ink pill. 4 s auto-dismiss, slide-in 240 ms from below.
 * Stateless: parent owns the message string; render `null` to hide.
 */

import { useEffect, useState } from "react";

type Props = {
  message: string | null;
  onDismiss: () => void;
};

export function Toast({ message, onDismiss }: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!message) return;
    // next-frame opacity flip drives the slide-in transition
    const enter = requestAnimationFrame(() => setVisible(true));
    const dismiss = window.setTimeout(() => {
      setVisible(false);
      // wait out the exit transition before clearing the message
      window.setTimeout(onDismiss, 240);
    }, 4000);
    return () => {
      cancelAnimationFrame(enter);
      window.clearTimeout(dismiss);
    };
  }, [message, onDismiss]);

  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        right: 32,
        bottom: 32,
        zIndex: 60,
        padding: "10px 16px",
        background: "var(--ink)",
        color: "var(--paper)",
        borderRadius: 999,
        fontFamily: "var(--font-mono), monospace",
        fontSize: 12,
        letterSpacing: "0.04em",
        boxShadow: "var(--shadow-float)",
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(12px)",
        transition: "opacity 240ms var(--ease-base), transform 240ms var(--ease-base)",
        pointerEvents: "none",
      }}
    >
      {message}
    </div>
  );
}
