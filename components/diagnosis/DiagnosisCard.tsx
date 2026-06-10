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
 *
 * Phase 7b: card grows from a tooltip into evidence. Rows top→bottom:
 *   1. Component anchor (severity dot + name + production usage + WCAG)
 *   2. Title
 *   3. Diagnosis paragraph (with layer-specific lede)
 *   4. Evidence strip — 3 inline mini-stats (sessions, segment, trend)
 *   ─── hairline ───
 *   5. Sparkline (32 px, 7 days)
 *   6. UX-principle pill ("via …")
 *   7. Related issue chips (skipped when empty)
 *   8. CTA (Show me the fix → / Revert + View details)
 */

import { useEffect, useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeftRight, Wand2 } from "lucide-react";
import { getSeverityColor, type Severity } from "@/lib/utils";
import type { HeatmapLayerId } from "@/components/canvas/LayerToggle";
import { Sparkline } from "./Sparkline";

export type RelatedIssueRef = { id: string; component: string };

export type DiagnosisCardData = {
  id: string;
  title: string;
  severity: Severity;
  component: string;
  diagnosis: string;
  uxPrinciple: string;
  wcagCriteria: string | null;
  productionUsageCount: number;
  evidence: {
    affectedSessions: string;
    topSegment: string;
    recentSpike: string;
  };
  trendData: number[];
  relatedIssues: RelatedIssueRef[];
};

type Props = {
  data: DiagnosisCardData;
  /** Drives outer enter/exit transitions. */
  open: boolean;
  /** Whether this issue is currently in fixed (post-morph) state. */
  isFixed?: boolean;
  /** Called when the user clicks the primary "Show me the fix" CTA (broken
   *  state) — Phase 8a routes this to the deep-dive page. */
  onShowFix?: (id: string) => void;
  /** Phase 9 — secondary "Apply fix here" CTA. Triggers the in-place morph
   *  on the home canvas. Only rendered for issues that have a built morph;
   *  falls back to a coming-soon toast handled by the parent for others. */
  onApplyFix?: (id: string) => void;
  /** Called when the user clicks "Revert" (fixed state). */
  onRevert?: (id: string) => void;
  /** Called when the user clicks "View change details" (fixed state). */
  onViewDetails?: (id: string) => void;
  /** Called when the user clicks the "Compare side-by-side" affordance.
   *  Phase 7c. Parent decides whether to open the compare overlay or surface
   *  a "coming soon for this issue" toast. */
  onCompare?: (id: string) => void;
  /** Called when a related-issue chip is clicked — parent handles handoff. */
  onRelatedClick?: (id: string) => void;
  /** Active heatmap layer — prepends a behavior summary in plain language. */
  layer?: HeatmapLayerId;
  reducedMotion?: boolean;
};

const FIXED_DIAGNOSIS_TEXT_BY_ID: Record<string, string> = {
  "ISS-001":
    "The fix raises the disabled-state contrast above WCAG 1.4.3, swaps the label to semibold paper-on-ink, and surfaces an inline error explaining what's missing. Heatmap reflects the projected cooling.",
  "ISS-002":
    "The fix widens drop zones from 4px to 24px, bringing Fitts's Law targets into reliable range. Heatmap reflects the projected cooling.",
  "ISS-010":
    "The fix surfaces explicit ON/OFF labels inside each toggle and pulses a 2px accent ring on active state, so users no longer need to infer state from knob position alone. Heatmap reflects the projected cooling.",
  "ISS-011":
    "The fix pins the widget arrangement and surfaces a persistence chip confirming layout will auto-restore. The dashboard now respects user customization across reloads. Heatmap reflects the projected cooling.",
};

/** Phase 9: projected post-fix evidence for every issue with a built morph.
 *  Other issues fall through to the broken-state numbers (still readable;
 *  just no projection pair). When more morphs ship, add their projected
 *  values here — keep the keys consistent with the morph-supported set in
 *  app/page.tsx (FIX_SUPPORTED). */
const FIXED_EVIDENCE_BY_ID: Record<
  string,
  { affectedSessions: string; topSegment: string; recentSpike: string }
> = {
  "ISS-001": {
    affectedSessions: "14.8k → 3.1k",
    topSegment: "Mobile 64% → 18%",
    recentSpike: "+12% → −71%",
  },
  "ISS-002": {
    affectedSessions: "12.7k → 2.4k",
    topSegment: "71% → 22%",
    recentSpike: "+23% → −84%",
  },
  "ISS-010": {
    affectedSessions: "3.7k → 0.9k",
    topSegment: "CVD 92% → 28%",
    recentSpike: "+2% → −62%",
  },
  "ISS-011": {
    affectedSessions: "5.0k → 0.6k",
    topSegment: "Customizers 47% → 8%",
    recentSpike: "−1% → −89%",
  },
};

/** Trend curve diving downward in the last two points — shows the projected
 *  cooling visually after the fix. Same shape across fixed issues for now. */
const FIXED_TREND_TAIL: number[] = [0.55, 0.65, 0.75, 0.85, 0.95, 0.4, 0.12];

/** Layer-specific lede prepended to the diagnosis paragraph. The vocabulary
 *  rule applies: never say "rage clicks" / "dead clicks" in user-facing copy
 *  — translate to plain language. The "via [principle]" pill is unchanged. */
const LAYER_PREFIX_BY_LAYER: Record<HeatmapLayerId, string> = {
  friction:   "",
  rageClicks: "Users repeatedly clicking. They're stuck. ",
  deadClicks: "Users tapping non-interactive elements. ",
  attention:  "Users lingering here longer than expected. ",
};

const SPARKLINE_HEIGHT = 32;
const CARD_INNER_WIDTH = 320 - 16 * 2; // outer width − padding

export function DiagnosisCard({
  data,
  open,
  isFixed = false,
  onShowFix,
  onApplyFix,
  onRevert,
  onViewDetails,
  onCompare,
  onRelatedClick,
  layer = "friction",
  reducedMotion = false,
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

  const evidence =
    isFixed && FIXED_EVIDENCE_BY_ID[data.id]
      ? FIXED_EVIDENCE_BY_ID[data.id]
      : data.evidence;
  const trendData = isFixed && FIXED_EVIDENCE_BY_ID[data.id]
    ? FIXED_TREND_TAIL
    : data.trendData;

  // The trend value is colored by direction; use --sev-critical for "+",
  // --friction-cool for "−" or "→ −". A "Steady" string stays --ink.
  const trendStr = evidence.recentSpike;
  const trendColor = /−|→ −|^-/.test(trendStr)
    ? "var(--friction-cool)"
    : /^\+|→ \+/.test(trendStr)
      ? "var(--sev-critical)"
      : "var(--ink)";

  // Diagnosis paragraph clamps to 3 lines on cards that already carry the
  // most rows (any with related chips). 4 lines otherwise. Empirically the
  // 3-line clamp keeps total height under ~440 px on the longest issues.
  const hasRelated = data.relatedIssues.length > 0;
  const diagnosisClamp = hasRelated ? 3 : 4;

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
          {/* ROW 1 — component anchor */}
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
                fontSize: 12,
                letterSpacing: "0.04em",
                color: "var(--ink)",
                fontWeight: 500,
              }}
            >
              {data.component}
            </span>
            <span
              aria-hidden
              style={{ color: "var(--slate)", fontSize: 11 }}
            >
              ·
            </span>
            <span
              style={{
                fontFamily: "var(--font-mono), monospace",
                fontSize: 11,
                letterSpacing: "0.02em",
                color: "var(--slate)",
              }}
            >
              {formatInstances(data.productionUsageCount)}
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

          {/* ROW 2 — title (with FIXED prefix in fixed state) */}
          <h3
            id={titleId}
            style={{
              marginTop: 8,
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

          {/* ROW 3 — diagnosis */}
          <p
            style={{
              marginTop: 8,
              fontFamily: "var(--font-geist), sans-serif",
              fontSize: 13,
              lineHeight: 1.5,
              color: "var(--graphite)",
              display: "-webkit-box",
              WebkitLineClamp: diagnosisClamp,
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

          {/* ROW 4 — evidence strip. Trend column gets a bit more width
              because the projection format ("+23% → −84%") is the longest
              value in the row; segment is medium; sessions is shortest. */}
          <div
            style={{
              marginTop: 8,
              display: "grid",
              gridTemplateColumns: "minmax(0, 0.85fr) minmax(0, 1fr) minmax(0, 1.15fr)",
              columnGap: 10,
            }}
          >
            <EvidenceStat label="SESSIONS" value={evidence.affectedSessions} />
            <EvidenceStat label="TOP SEGMENT" value={evidence.topSegment} divider />
            <EvidenceStat
              label="TREND"
              value={evidence.recentSpike}
              valueColor={trendColor}
              divider
            />
          </div>

          {/* HAIRLINE — separates the metrics zone from the trend visualization */}
          <div
            aria-hidden
            style={{
              marginTop: 8,
              height: 1,
              background: "var(--warm-gray-50)",
            }}
          />

          {/* ROW 5 — sparkline */}
          <div style={{ marginTop: 8 }}>
            <div
              style={{
                fontFamily: "var(--font-mono), monospace",
                fontSize: 10,
                letterSpacing: "0.08em",
                color: "var(--slate)",
                marginBottom: 4,
              }}
            >
              LAST 7 DAYS
            </div>
            <Sparkline
              data={trendData}
              width={CARD_INNER_WIDTH}
              height={SPARKLINE_HEIGHT}
              reducedMotion={reducedMotion}
            />
          </div>

          {/* ROW 6 — UX principle pill (unchanged across states) */}
          <div
            style={{
              marginTop: 8,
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

          {/* ROW 7 — related issues (skipped if empty) */}
          {hasRelated && (
            <div style={{ marginTop: 8 }}>
              <div
                style={{
                  fontFamily: "var(--font-mono), monospace",
                  fontSize: 10,
                  letterSpacing: "0.08em",
                  color: "var(--slate)",
                  marginBottom: 6,
                }}
              >
                RELATED
              </div>
              <div className="flex flex-wrap" style={{ gap: 6 }}>
                {data.relatedIssues.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onRelatedClick?.(r.id)}
                    className="related-chip"
                    style={{
                      background: "var(--warm-gray-50)",
                      borderRadius: 999,
                      padding: "4px 10px",
                      border: 0,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      transition: "background 120ms var(--ease-base)",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "var(--font-mono), monospace",
                        fontSize: 10,
                        letterSpacing: "0.04em",
                        color: "var(--slate)",
                      }}
                    >
                      {r.id}
                    </span>
                    <span
                      style={{
                        fontFamily: "var(--font-mono), monospace",
                        fontSize: 10,
                        color: "var(--slate)",
                      }}
                      aria-hidden
                    >
                      ·
                    </span>
                    <span
                      style={{
                        fontFamily: "var(--font-geist), sans-serif",
                        fontSize: 11,
                        fontWeight: 500,
                        color: "var(--graphite)",
                      }}
                    >
                      {r.component}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ROW 8a — Compare side-by-side affordance (Phase 7c). Sits above
              the primary CTA so the morph-in-place flow remains the default
              path; compare is the deeper, deliberate choice. */}
          <div style={{ marginTop: 12 }}>
            <button
              type="button"
              onClick={() => onCompare?.(data.id)}
              className="cta-compare"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 10px",
                borderRadius: 999,
                background: "transparent",
                border: 0,
                cursor: "pointer",
                fontFamily: "var(--font-geist), sans-serif",
                fontWeight: 500,
                fontSize: 12,
                color: "var(--graphite)",
                transition: "background 120ms var(--ease-base)",
              }}
            >
              <ArrowLeftRight
                size={14}
                strokeWidth={1.8}
                style={{ color: "var(--slate)" }}
                aria-hidden
              />
              Compare side-by-side
            </button>
          </div>

          {/* ROW 8b — CTA */}
          <div
            style={{
              marginTop: 8,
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
                  className="cta-details cta-nudge"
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
                  View change details{" "}
                  <span className="cta-arrow" aria-hidden>
                    →
                  </span>
                </button>
              </>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  alignItems: "flex-start",
                }}
              >
                <button
                  type="button"
                  onClick={() => onShowFix?.(data.id)}
                  className="cta-show-fix cta-nudge"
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
                  Show me the fix{" "}
                  <span className="cta-arrow" aria-hidden>
                    →
                  </span>
                </button>
                {/* Phase 9 — secondary "Apply fix here" CTA. Lower visual
                    weight than the primary; routes the in-place morph back
                    to the home canvas without leaving the page. Always
                    rendered on broken cards; the parent decides whether to
                    morph or surface a coming-soon toast for issues without
                    a built morph yet. */}
                <button
                  type="button"
                  onClick={() => onApplyFix?.(data.id)}
                  className="cta-apply-fix"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 2,
                    background: "transparent",
                    border: 0,
                    padding: 0,
                    fontFamily: "var(--font-geist), sans-serif",
                    fontWeight: 500,
                    fontSize: 12,
                    color: "var(--graphite)",
                    cursor: "pointer",
                    transition: "color 120ms var(--ease-base)",
                  }}
                >
                  <Wand2
                    size={12}
                    strokeWidth={1.6}
                    style={{
                      marginRight: 6,
                      color: "var(--graphite)",
                    }}
                    aria-hidden
                  />
                  Apply fix here
                </button>
              </div>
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
        /* Pass 5 affordance: the arrow on "Show me the fix" / "View
           change details" nudges right on hover. Tells the user the
           CTA leads SOMEWHERE without needing a tour to explain it. */
        :global(.cta-nudge .cta-arrow) {
          display: inline-block;
          transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        :global(.cta-nudge:hover .cta-arrow),
        :global(.cta-nudge:focus-visible .cta-arrow) {
          transform: translateX(4px);
        }
        @media (prefers-reduced-motion: reduce) {
          :global(.cta-nudge .cta-arrow) {
            transition: none;
          }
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
        :global(.cta-compare:hover) {
          background: var(--warm-gray-50);
        }
        :global(.cta-compare:focus-visible) {
          outline: 2px solid var(--graphite);
          outline-offset: 2px;
        }
        :global(.cta-apply-fix:hover) {
          color: var(--ink) !important;
        }
        :global(.cta-apply-fix:focus-visible) {
          outline: 2px solid var(--graphite);
          outline-offset: 2px;
          border-radius: 4px;
        }
        :global(.related-chip:hover) {
          background: var(--warm-gray-100) !important;
        }
        :global(.related-chip:focus-visible) {
          outline: 2px solid var(--graphite);
          outline-offset: 2px;
          border-radius: 999px;
        }
      `}</style>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function EvidenceStat({
  label,
  value,
  valueColor,
  divider,
}: {
  label: string;
  value: string;
  valueColor?: string;
  divider?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 2,
        paddingLeft: divider ? 12 : 0,
        borderLeft: divider ? "1px solid var(--warm-gray-50)" : "none",
        minWidth: 0,
      }}
    >
      <span
        style={{
          fontFamily: "var(--font-mono), monospace",
          fontSize: 9,
          letterSpacing: "0.08em",
          color: "var(--slate)",
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 11.5,
          fontWeight: 500,
          color: valueColor ?? "var(--ink)",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
          letterSpacing: "-0.005em",
        }}
        title={value}
      >
        {value}
      </span>
    </div>
  );
}

/** Compact production-scale instance count.
 *  Below 1000 → integer with thousands separator; 1000+ → "Xk" with one
 *  decimal (trailing .0 dropped). Pluralizes "instances" universally — the
 *  card never ships a single-instance component anyway, and "1 instance"
 *  reads as a special-case bug to a casual reader. */
function formatInstances(n: number): string {
  const formatted =
    n >= 1000
      ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`
      : n.toLocaleString("en-US");
  return `${formatted} instances`;
}
