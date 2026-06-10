"use client";

/**
 * DeltaBadge — small pill that lives in the HeroScrubber header strip.
 * Shows whether the selected window's health is up, down, or flat versus
 * the prior equivalent window. The number itself is in tabular mono so
 * it can tween in place without layout shift.
 *
 * Colors follow Pulse semantic tokens:
 *   - up    → --accent  (cooler, fewer issues; brand-friendly)
 *   - down  → --critical (warm coral; more issues)
 *   - flat  → --slate   (neutral, no signal)
 *
 * Accessibility: the pill carries a full descriptive aria-label so
 * screen readers don't have to interpret the triangle character.
 */

import type { HealthDelta } from "@/lib/scrubberMetrics";

const ARROW: Record<HealthDelta["direction"], string> = {
  up: "▲",
  down: "▼",
  flat: "−",
};

const COLOR: Record<HealthDelta["direction"], string> = {
  up: "var(--accent)",
  down: "var(--critical, var(--sev-critical))",
  flat: "var(--slate)",
};

const LONG: Record<HealthDelta["direction"], string> = {
  up: "improved",
  down: "worsened",
  flat: "unchanged",
};

export function DeltaBadge({ delta }: { delta: HealthDelta }) {
  const color = COLOR[delta.direction];
  const arrow = ARROW[delta.direction];
  const valueText = delta.direction === "flat" ? "0" : String(delta.value);

  return (
    <div
      role="status"
      aria-label={`Health score ${LONG[delta.direction]} by ${valueText} versus the prior window`}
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
        aria-hidden
        style={{
          fontSize: 11,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "var(--slate)",
        }}
      >
        Health
      </span>
      <span
        aria-hidden
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          fontFamily: "var(--font-mono), monospace",
          fontSize: 13,
          fontVariantNumeric: "tabular-nums",
          color,
          fontWeight: 600,
        }}
      >
        <span>{arrow}</span>
        <span>{valueText}</span>
      </span>
    </div>
  );
}
