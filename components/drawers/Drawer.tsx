"use client";

/**
 * Drawer — shared right-side drawer chrome used by ComponentsDrawer and
 * WeeklyBriefDrawer.
 *
 * Slides in from the right edge. 480 px wide, full viewport height,
 * --cream bg with a soft floating shadow on the left edge. Esc closes;
 * clicking the dimmed backdrop closes; the drawer panel itself swallows
 * pointer events.
 *
 * Animation
 *   Open:  backdrop fade 240 ms; panel translateX 100 % → 0 over 320 ms
 *   Close: backdrop fade 200 ms; panel translateX 0 → 100 % over 240 ms
 *
 * prefers-reduced-motion: snap in/out, no transforms.
 */

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { X } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Title rendered in the sticky header. */
  title: string;
  /** Optional eyebrow rendered above the title (mono uppercase). */
  eyebrow?: string;
  /** Subtitle rendered under the title. */
  subtitle?: string;
  /** Optional right-aligned action in the header (e.g. Share button). */
  headerAction?: ReactNode;
  reducedMotion?: boolean;
  children: ReactNode;
};

export function Drawer({
  open,
  onClose,
  title,
  eyebrow,
  subtitle,
  headerAction,
  reducedMotion = false,
  children,
}: Props) {
  // Two-stage mount/unmount so the open/close animations run.
  const [mounted, setMounted] = useState(open);
  const [animatedIn, setAnimatedIn] = useState(open && reducedMotion);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      setMounted(true);
      if (reducedMotion) {
        setAnimatedIn(true);
        return;
      }
      // rAF-deferred so the element mounts at translateX(100%) before
      // transitioning to 0 — avoids the "appears already open" flash.
      const id = requestAnimationFrame(() => setAnimatedIn(true));
      return () => cancelAnimationFrame(id);
    }
    setAnimatedIn(false);
    if (reducedMotion) {
      setMounted(false);
      return;
    }
    closeTimerRef.current = window.setTimeout(() => setMounted(false), 240);
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [open, reducedMotion]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!mounted) return null;

  const visible = animatedIn;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        pointerEvents: "auto",
      }}
    >
      {/* Backdrop — quiet dim. Clicking closes. */}
      <div
        aria-hidden
        onClick={onClose}
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(40, 30, 20, 0.18)",
          opacity: reducedMotion ? (visible ? 1 : 0) : visible ? 1 : 0,
          transition: reducedMotion
            ? "none"
            : visible
            ? "opacity 240ms var(--ease-base)"
            : "opacity 200ms var(--ease-base)",
        }}
      />

      {/* Panel */}
      <div
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          bottom: 0,
          width: "min(480px, 100vw)",
          background: "var(--cream)",
          borderLeft: "1px solid var(--warm-gray-100)",
          boxShadow: "-12px 0 32px -8px rgba(40, 30, 20, 0.12)",
          display: "flex",
          flexDirection: "column",
          transform: visible ? "translateX(0)" : "translateX(100%)",
          transition: reducedMotion
            ? "none"
            : visible
            ? "transform 320ms var(--ease-base)"
            : "transform 240ms var(--ease-base)",
          willChange: "transform",
        }}
      >
        {/* Sticky header */}
        <div
          style={{
            position: "sticky",
            top: 0,
            zIndex: 1,
            background: "var(--cream)",
            borderBottom: "1px solid var(--warm-gray-50)",
            padding: "20px 24px",
            display: "flex",
            alignItems: "flex-start",
            gap: 12,
          }}
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            {eyebrow && (
              <div
                style={{
                  fontFamily: "var(--font-mono), monospace",
                  fontSize: 11,
                  letterSpacing: "0.10em",
                  textTransform: "uppercase",
                  color: "var(--slate)",
                  marginBottom: 4,
                }}
              >
                {eyebrow}
              </div>
            )}
            <h2
              style={{
                margin: 0,
                fontFamily: "var(--font-geist), sans-serif",
                fontWeight: 600,
                fontSize: 20,
                lineHeight: 1.2,
                color: "var(--ink)",
                letterSpacing: "-0.01em",
              }}
            >
              {title}
            </h2>
            {subtitle && (
              <p
                style={{
                  margin: "4px 0 0",
                  fontFamily: "var(--font-geist), sans-serif",
                  fontSize: 13,
                  color: "var(--graphite)",
                  lineHeight: 1.4,
                }}
              >
                {subtitle}
              </p>
            )}
          </div>
          {headerAction}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="drawer-close"
            style={{
              flexShrink: 0,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 32,
              height: 32,
              borderRadius: 8,
              background: "transparent",
              border: 0,
              color: "var(--graphite)",
              cursor: "pointer",
              transition: "background 120ms var(--ease-base), color 120ms var(--ease-base)",
            }}
          >
            <X size={16} strokeWidth={1.8} />
          </button>
        </div>

        {/* Scrollable body */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
          }}
        >
          {children}
        </div>

        <style jsx>{`
          :global(.drawer-close:hover) {
            background: var(--warm-gray-50);
            color: var(--ink);
          }
          :global(.drawer-close:focus-visible) {
            outline: 2px solid var(--accent);
            outline-offset: 2px;
          }
        `}</style>
      </div>
    </div>
  );
}
