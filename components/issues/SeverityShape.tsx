"use client";

/**
 * SeverityShape — encodes issue severity as BOTH a shape and a color
 * (square=critical, triangle=warning, circle=info).
 *
 * Per the adversarial accessibility critique on the instrument-upgrade
 * spec: color-only severity encoding fails WCAG 1.4.1 (Use of Color)
 * for deuteranopes and users on high-contrast themes. Pairing shape
 * with color gives a redundant cue that survives both. The shape is
 * announced via aria-label so screen readers don't have to parse SVG.
 *
 * Used by ConnectedIssuesPanel rows (Pass 4) and will be reused by
 * the future Δ-Friction list (Pass 3) and DiagnosisCard severity dot
 * (Pass 5 affordance audit).
 */

import type { Severity } from "@/lib/utils";

type Props = {
  severity: Severity;
  /** Size in px. Defaults to 14 to fit a 32px row comfortably. */
  size?: number;
};

const COLOR_FOR: Record<Severity, string> = {
  critical: "var(--sev-critical)",
  high: "var(--sev-high)",
  medium: "var(--sev-medium)",
  low: "var(--sev-low)",
};

const SHAPE_LABEL_FOR: Record<Severity, string> = {
  critical: "Critical severity",
  high: "High severity",
  medium: "Medium severity",
  low: "Low severity",
};

function CriticalSquare({ size }: { size: number }) {
  // Square — strongest visual weight. Filled.
  return (
    <rect
      x={1}
      y={1}
      width={size - 2}
      height={size - 2}
      fill={COLOR_FOR.critical}
      rx={1.5}
    />
  );
}

function HighTriangle({
  size,
  color,
}: {
  size: number;
  color: string;
}) {
  // Upward triangle — used for high + medium (both warning-ish), tinted
  // separately by color.
  const inset = 1.5;
  return (
    <polygon
      points={`${size / 2},${inset} ${size - inset},${size - inset} ${inset},${size - inset}`}
      fill={color}
    />
  );
}

function InfoCircle({
  size,
  color,
}: {
  size: number;
  color: string;
}) {
  return (
    <circle
      cx={size / 2}
      cy={size / 2}
      r={(size - 2) / 2}
      fill={color}
    />
  );
}

export function SeverityShape({ severity, size = 14 }: Props) {
  let body: React.ReactNode;
  switch (severity) {
    case "critical":
      body = <CriticalSquare size={size} />;
      break;
    case "high":
      body = <HighTriangle size={size} color={COLOR_FOR.high} />;
      break;
    case "medium":
      body = <HighTriangle size={size} color={COLOR_FOR.medium} />;
      break;
    case "low":
    default:
      body = <InfoCircle size={size} color={COLOR_FOR.low} />;
      break;
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={SHAPE_LABEL_FOR[severity]}
      style={{ display: "inline-block", flexShrink: 0 }}
    >
      {body}
    </svg>
  );
}
