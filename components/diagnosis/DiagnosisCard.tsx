"use client";

/**
 * DiagnosisCard — floating popover anchored next to a hot zone.
 *
 * NOT a modal, NOT a drawer — absolutely positioned in the canvas overlay
 * by the parent (DiagnosisOverlay). This component is purely presentational;
 * positioning + open/close lifecycle live in the parent.
 *
 * Outer enter: opacity 0→1, scale 0.96→1, translateY 4→0 over 240 ms.
 * Outer exit: opacity → 0, translateY 0→2 over 180 ms with a 200 ms delay
 * (so the leader line can retract first — total close ≈ 380 ms).
 *
 * Phase 5: when `isFixed` flips, the inner content cross-fades over 240 ms
 * (mode="wait" — exit then enter, 120 ms each). Severity dot mutes to
 * --graphite, title gains a "FIXED ·" mono prefix in --friction-cool, the
 * diagnosis paragraph swaps to a fix-summary blurb, and the lone CTA is
 * replaced by Revert + View change details.
 */

import { useEffect, useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { getSeverityColor, type Severity } from "@/lib/utils";
import type { HeatmapLayerId } from "@/components/canvas/LayerToggle";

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
  /** Drives outer enter/exit transitions. */
  open: boolean;
  /** Whether this issue is currently in fixed (post-morph) state. */
  isFixed?: boolean;
  /** Called when the user clicks the "Show me the fix" CTA (broken state). */
  onShowFix?: (id: string) => void;
  /** Called when the user clicks "Revert" (fixed state). */
  onRevert?: (id: string) => void;
  /** Called when the user clicks "View change details" (fixed state). */
  onViewDetails?: (id: string) => void;
  /** Active heatmap layer — prepends a behavior summary in plain language. */
  layer?: HeatmapLayerId;
};

const FIXED_DIAGNOSIS_TEXT_BY_ID: Record<string, string> = {
  "ISS-002":
    "The fix widens drop zones from 4px to 24px, bringing Fitts's Law targets into reliable range. Heatmap reflects the projected cooling.",
};

/** Layer-specific lede prepended to the diagnosis paragraph. The vocabulary
 *  rule applies: never say "rage clicks" / "dead clicks" in user-facing copy
 *  — translate to plain language. The "via [principle]" pill is unchanged. */
const LAYER_PREFIX_BY_LAYER: Record<HeatmapLayerId, string> = {
  friction:   "",
  rageClicks: "Users repeatedly clicking — they're stuck. ",
  deadClicks: "Users tapping non-interactive elements. ",
  attention:  "Users lingering here longer than expected. ",
};

export function DiagnosisCard({
  data,
  open,
  isFixed = false,
  onShowFix,
  onRevert,
  onViewDetails,
  layer = "friction",
}: Props) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (!open) {
      setMounted(false);
      return;
    }
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, [open]);

  const visible = open && mounted;
  const sevColor = isFixed ? "var(--graphite)" : getSeverityColor(data.severity);
  const fixedText = FIXED_DIAGNOSIS_TEXT_BY_ID[data.id] ?? data.diagnosis;
  // Friction is the existing default — empty prefix preserves Phase 4-6 copy.
  // Other layers prepend a behavior summary; not shown in fixed state since
  // the fix-summary text is layer-agnostic.
  const layerPrefix = isFixed ? "" : LAYER_PREFIX_BY_LAYER[layer];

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
        transition: open
          ? "opacity 240ms var(--ease-base), transform 240ms var(--ease-base)"
          : "opacity 180ms var(--ease-base) 200ms, transform 180ms var(--ease-base) 200ms",
        pointerEvents: visible ? "auto" : "none",
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${isFixed ? "fixed" : "broken"}|${layer}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12, ease: [0.32, 0.72, 0, 1] }}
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

          {/* Title (with FIXED prefix in fixed state) */}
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
            {isFixed && (
              <span
                style={{
                  fontFamily: "var(--font-mono), monospace",
                  fontSize: 11,
                  letterSpacing: "0.08em",
                  color: "var(--friction-cool)",
                  marginRight: 6,
                  fontWeight: 500,
                }}
              >
                FIXED ·
              </span>
            )}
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
            {layerPrefix && (
              <span style={{ color: "var(--ink)", fontWeight: 500 }}>
                {layerPrefix}
              </span>
            )}
            {isFixed ? fixedText : data.diagnosis}
          </p>

          {/* UX principle pill — unchanged across states */}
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
                fontFamily: "var(--font-geist), sans-serif",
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

          {/* CTA — broken: single accent link; fixed: Revert + View details */}
          <div
            style={{
              marginTop: 14,
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            {isFixed ? (
              <>
                <button
                  type="button"
                  onClick={() => onRevert?.(data.id)}
                  className="cta-revert"
                  style={{
                    background: "transparent",
                    border: "1px solid var(--warm-gray-100)",
                    borderRadius: 999,
                    padding: "6px 12px",
                    fontFamily: "var(--font-geist), sans-serif",
                    fontWeight: 500,
                    fontSize: 12,
                    color: "var(--graphite)",
                    cursor: "pointer",
                  }}
                >
                  Revert
                </button>
                <button
                  type="button"
                  onClick={() => onViewDetails?.(data.id)}
                  className="cta-details"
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
                  View change details →
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onShowFix?.(data.id)}
                className="cta-show-fix"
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
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      <style jsx>{`
        :global(.cta-show-fix:hover),
        :global(.cta-details:hover) {
          text-decoration: underline;
          text-underline-offset: 2px;
        }
        :global(.cta-show-fix:focus-visible),
        :global(.cta-details:focus-visible) {
          outline: 2px solid var(--accent);
          outline-offset: 2px;
          border-radius: 4px;
        }
        :global(.cta-revert:hover) {
          background: var(--warm-gray-50);
        }
        :global(.cta-revert:focus-visible) {
          outline: 2px solid var(--graphite);
          outline-offset: 2px;
        }
      `}</style>
    </div>
  );
}
