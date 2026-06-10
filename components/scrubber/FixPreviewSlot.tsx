"use client";

/**
 * FixPreviewSlot — slim 72px strip directly under the canvas that lights
 * up when the scrubber thumb passes over a ship-event marker. Shows the
 * fix that shipped, the impact delta, and a 2-line diff snippet.
 *
 * This is the cause-and-effect loop: the user scrubs through time, the
 * canvas re-pulses (the friction heatmap re-renders against the same
 * substrate), and THIS slot answers "what changed at that moment?".
 *
 * Accessibility:
 *  - aria-live="polite" container so the activation is announced to AT
 *  - aria-label on the section gives screen readers a stable name
 *  - the diff snippet is in a <pre> with role="figure" + aria-describedby
 *    so the textual delta sits beside the code, not buried in syntax
 *  - prefers-reduced-motion: slide-up animation is disabled; the slot
 *    just appears/disappears
 *
 * Empty state: shows the most-recently-shipped fix at 50% opacity with
 * "No recent fix in this window" instead. Always-present skeleton is
 * less jumpy than a slot that pops in/out of layout.
 */

import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, Wrench } from "lucide-react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import type { ShipEvent } from "@/lib/scrubberMetrics";
import fixPreviews from "@/data/fix-previews.json";

type FixPreviewRecord = {
  loadingStatusText?: string;
  typedDiffChunks?: string[];
  impactDelta?: string;
  pushToastSuffix?: string;
};

type Props = {
  /** Active ship event (returned by findActiveShipEvent). Null = empty state. */
  activeEvent: ShipEvent | null;
  /** Most-recent ship event (used as the empty-state preview). */
  fallbackEvent: ShipEvent | null;
  /** Hands the user off to the deep-dive page for the active fix. */
  onOpenDiff?: (issueId: string) => void;
};

function lookupFix(issueId: string | undefined): FixPreviewRecord | null {
  if (!issueId) return null;
  const data = (fixPreviews as Record<string, FixPreviewRecord>)[issueId];
  return data ?? null;
}

export function FixPreviewSlot({
  activeEvent,
  fallbackEvent,
  onOpenDiff,
}: Props) {
  const reducedMotion = useReducedMotion();
  const announceId = useId();
  const [appeared, setAppeared] = useState(false);
  const prevActiveIdRef = useRef<string | null>(null);

  // Trigger the slide-up animation only when activeEvent FLIPS from null
  // to set (or from one event to another), not on every render.
  useEffect(() => {
    if (reducedMotion) return;
    const currentId = activeEvent?.issueId ?? null;
    if (currentId !== prevActiveIdRef.current) {
      prevActiveIdRef.current = currentId;
      if (currentId !== null) {
        setAppeared(false);
        const id = window.requestAnimationFrame(() => setAppeared(true));
        return () => window.cancelAnimationFrame(id);
      }
    }
  }, [activeEvent, reducedMotion]);

  const display = activeEvent ?? fallbackEvent;
  const isActive = activeEvent !== null;
  const fix = lookupFix(display?.issueId);

  // Build a 2-line diff snippet. The typedDiffChunks array is a sequence
  // of lines; pick the first line that begins with "-" and the first
  // line that begins with "+" so the snippet shows the actual change,
  // not just the surrounding context lines.
  const diffLines = (() => {
    const lines = (fix?.typedDiffChunks ?? []).flatMap((c) =>
      c.split(/\n/).filter(Boolean),
    );
    const minus = lines.find((l) => l.trimStart().startsWith("-"));
    const plus = lines.find((l) => l.trimStart().startsWith("+"));
    return [minus, plus].filter((x): x is string => typeof x === "string");
  })();

  return (
    <section
      aria-label="Recent fix preview"
      aria-live="polite"
      style={{
        marginTop: 24,
        background: "var(--cream)",
        border: "1px solid var(--warm-gray-100)",
        borderRadius: "var(--radius-md, 14px)",
        borderLeft: `2px solid ${isActive ? "var(--accent)" : "var(--warm-gray-100)"}`,
        padding: "14px 18px",
        opacity: display ? (isActive ? 1 : 0.55) : 0.4,
        transform:
          reducedMotion || !isActive
            ? "translateY(0)"
            : appeared
            ? "translateY(0)"
            : "translateY(8px)",
        transition: reducedMotion
          ? "none"
          : "opacity 220ms var(--ease-base, ease), transform 220ms var(--ease-base, ease), border-color 220ms var(--ease-base, ease)",
        fontFamily: "var(--font-geist), sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          minHeight: 44,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
          <span
            aria-hidden
            style={{
              display: "grid",
              placeItems: "center",
              width: 28,
              height: 28,
              borderRadius: 999,
              background: isActive ? "var(--accent)" : "var(--warm-gray-50)",
              color: isActive ? "var(--cream)" : "var(--slate)",
              flexShrink: 0,
            }}
          >
            <Wrench size={14} strokeWidth={1.8} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div
              id={announceId}
              style={{
                fontFamily: "var(--font-mono), monospace",
                fontSize: 11,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: "var(--slate)",
                marginBottom: 2,
              }}
            >
              {isActive ? "Fix shipped" : "Most recent fix"}
            </div>
            <div
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: "var(--ink)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {display ? display.label : "No recent fix in this window"}
              {display && (
                <span
                  style={{
                    color: "var(--graphite)",
                    fontWeight: 400,
                    marginLeft: 6,
                  }}
                >
                  · {display.impact}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Inline diff snippet — only when we actually have lines. */}
        {diffLines.length > 0 && (
          <pre
            role="figure"
            aria-describedby={announceId}
            style={{
              margin: 0,
              padding: "6px 10px",
              background: "var(--paper)",
              border: "1px solid var(--warm-gray-50)",
              borderRadius: 8,
              fontFamily: "var(--font-mono), monospace",
              fontSize: 11,
              lineHeight: 1.45,
              color: "var(--graphite)",
              maxWidth: 360,
              overflow: "hidden",
            }}
          >
            {diffLines.map((line, i) => {
              const isPlus = line.trimStart().startsWith("+");
              const isMinus = line.trimStart().startsWith("-");
              return (
                <span
                  key={i}
                  style={{
                    display: "block",
                    color: isPlus
                      ? "var(--accent-ink)"
                      : isMinus
                      ? "var(--critical, var(--sev-critical))"
                      : "var(--graphite)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {line}
                </span>
              );
            })}
          </pre>
        )}

        {display && (
          <button
            type="button"
            onClick={() => display && onOpenDiff?.(display.issueId)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 14px",
              borderRadius: 999,
              border: "1px solid var(--warm-gray-100)",
              background: "var(--paper)",
              color: "var(--ink)",
              fontFamily: "var(--font-geist), sans-serif",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <span>Open diff</span>
            <ArrowRight size={13} strokeWidth={2} aria-hidden />
          </button>
        )}
      </div>
    </section>
  );
}
