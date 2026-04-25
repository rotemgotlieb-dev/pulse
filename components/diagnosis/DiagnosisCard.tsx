"use client";

/**
 * DiagnosisCard — floating popover anchored next to a hot zone.
 *
 * NOT a modal, NOT a drawer — absolutely positioned in the canvas overlay
 * by the parent (DiagnosisOverlay). This component is purely presentational;
 * positioning + open/close lifecycle live in the parent.
 *
 * Enter: opacity 0→1, scale 0.96→1, translateY 4→0 over 240 ms.
 * Exit: opacity → 0, translateY 0→2 over 180 ms (no scale on exit).
 */

import { useEffect, useId, useState } from "react";
import { getSeverityColor, type Severity } from "@/lib/utils";

export type DiagnosisCardData = {
  id: string;
  title: string;
  severity: Severity;
  component: string;
  diagnosis: string;
  uxPrinciple: string;
  wcagCriteria: string | null;
};

type Props = {
  data: DiagnosisCardData;
  /** Drives enter/exit transitions. */
  open: boolean;
  /** Called when the user clicks the "Show me the fix" CTA. */
  onShowFix?: (id: string) => void;
};

export function DiagnosisCard({ data, open, onShowFix }: Props) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);

  // next-frame opacity flip → real CSS transition (vs. instant style apply)
  useEffect(() => {
    if (!open) {
      setMounted(false);
      return;
    }
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, [open]);

  const visible = open && mounted;
  const sevColor = getSeverityColor(data.severity);

  return (
    <div
      role="dialog"
      aria-labelledby={titleId}
      style={{
        width: 320,
        padding: 16,
        background: "var(--cream)",
        borderRadius: "var(--radius-md)",
        boxShadow: "var(--shadow-float)",
        opacity: visible ? 1 : 0,
        transform: visible
          ? "translateY(0) scale(1)"
          : open
          ? "translateY(4px) scale(0.96)"
          : "translateY(2px) scale(1)",
        // Exit waits 200 ms so the leader line can retract first, then
        // the card fades over 180 ms — total close ≈ 380 ms.
        transition: open
          ? "opacity 240ms var(--ease-base), transform 240ms var(--ease-base)"
          : "opacity 180ms var(--ease-base) 200ms, transform 180ms var(--ease-base) 200ms",
        // Pointer events on so the card stays open when the user moves onto it.
        pointerEvents: visible ? "auto" : "none",
      }}
    >
      {/* Top row */}
      <div className="flex items-center gap-2" style={{ minHeight: 14 }}>
        <span
          aria-hidden
          style={{
            width: 8,
            height: 8,
            borderRadius: 999,
            background: sevColor,
            display: "inline-block",
            flexShrink: 0,
          }}
        />
        <span
          style={{
            fontFamily: "var(--font-mono), monospace",
            fontSize: 11,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: "var(--slate)",
          }}
        >
          {data.component}
        </span>
        {data.wcagCriteria && (
          <span
            style={{
              marginLeft: "auto",
              fontFamily: "var(--font-mono), monospace",
              fontSize: 10,
              letterSpacing: "0.04em",
              color: "var(--graphite)",
              background: "var(--warm-gray-50)",
              borderRadius: 4,
              padding: "4px 8px",
            }}
          >
            WCAG {data.wcagCriteria}
          </span>
        )}
      </div>

      {/* Title */}
      <h3
        id={titleId}
        style={{
          marginTop: 6,
          fontFamily: "var(--font-geist), sans-serif",
          fontWeight: 600,
          fontSize: 15,
          lineHeight: 1.3,
          color: "var(--ink)",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {data.title}
      </h3>

      {/* Diagnosis */}
      <p
        style={{
          marginTop: 12,
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 13,
          lineHeight: 1.5,
          color: "var(--graphite)",
          display: "-webkit-box",
          WebkitLineClamp: 4,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {data.diagnosis}
      </p>

      {/* UX principle pill */}
      <div
        style={{
          marginTop: 12,
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          background: "var(--warm-gray-50)",
          borderRadius: 999,
          padding: "4px 10px",
        }}
      >
        <span
          style={{
            fontFamily: "var(--font-serif), serif",
            fontStyle: "italic",
            fontSize: 11,
            color: "var(--slate)",
          }}
        >
          via
        </span>
        <span
          style={{
            fontFamily: "var(--font-mono), monospace",
            fontSize: 10,
            letterSpacing: "0.04em",
            color: "var(--graphite)",
          }}
        >
          {data.uxPrinciple}
        </span>
      </div>

      {/* CTA */}
      <div style={{ marginTop: 14, display: "flex" }}>
        <button
          type="button"
          onClick={() => onShowFix?.(data.id)}
          className="show-fix-cta"
          style={{
            background: "transparent",
            border: 0,
            padding: 0,
            fontFamily: "var(--font-geist), sans-serif",
            fontWeight: 500,
            fontSize: 13,
            color: "var(--accent)",
            cursor: "pointer",
          }}
        >
          Show me the fix →
        </button>
      </div>

      <style jsx>{`
        .show-fix-cta:hover {
          text-decoration: underline;
          text-underline-offset: 2px;
        }
        .show-fix-cta:focus-visible {
          outline: 2px solid var(--accent);
          outline-offset: 2px;
          border-radius: 4px;
        }
      `}</style>
    </div>
  );
}
