"use client";

/**
 * DeltaBadge — small pill in the HeroScrubber header strip showing the
 * Δ-intensity readout (spec lock #2, reference adjusted): the percent
 * difference between heatmap intensity at the playhead and the week
 * average. Answers "is this moment better or worse than my baseline?"
 *
 * Colors follow the friction palette with text-safe ink variants:
 *   - up   → --sev-critical       (more friction here = worse)
 *   - down → --friction-cool-ink  (less friction here = better)
 *   - flat → --slate
 *
 * The badge is aria-hidden: HeroScrubber owns a debounced polite live
 * region for the same value, so screen readers hear one announcement
 * after the scrub settles instead of one per drag frame.
 */

import type { IntensityDelta } from "@/lib/scrubberMetrics";

const ARROW: Record<IntensityDelta["direction"], string> = {
  up: "▲",
  down: "▼",
  flat: "−",
};

const COLOR: Record<IntensityDelta["direction"], string> = {
  up: "var(--sev-critical-ink)",
  down: "var(--friction-cool-ink)",
  flat: "var(--slate)",
};

export function DeltaBadge({ delta }: { delta: IntensityDelta }) {
  const valueText =
    delta.direction === "flat" ? "0%" : `${Math.abs(delta.percent)}%`;

  return (
    <div
      aria-hidden
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        padding: "4px 10px",
        borderRadius: 999,
        background: "var(--cream)",
        border: "1px solid var(--warm-gray-100)",
        fontFamily: "var(--font-geist), sans-serif",
        color: "var(--graphite)",
      }}
    >
      <span
        style={{
          fontSize: 11,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "var(--slate)",
        }}
      >
        Friction
      </span>
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          fontFamily: "var(--font-mono), monospace",
          fontSize: 13,
          fontVariantNumeric: "tabular-nums",
          color: COLOR[delta.direction],
          fontWeight: 600,
          transition: "color 240ms var(--ease-base)",
        }}
      >
        <span>{ARROW[delta.direction]}</span>
        <span>{valueText}</span>
      </span>
    </div>
  );
}
