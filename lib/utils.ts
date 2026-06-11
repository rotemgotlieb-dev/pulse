import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Compose className strings with clsx + dedupe conflicting Tailwind classes
 * via tailwind-merge. The Tailwind-merge upgrade comes from the shadcn
 * stack landed in F1; the rest of this file is preserved from the
 * pre-shadcn Pulse helpers.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(n: number): string {
  if (n >= 1000) {
    return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  }
  return n.toString();
}

export type Severity = "critical" | "high" | "medium" | "low";

export function getSeverityColor(severity: Severity | string): string {
  switch (severity) {
    case "critical": return "var(--sev-critical)";
    case "high":     return "var(--sev-high)";
    case "medium":   return "var(--sev-medium)";
    case "low":      return "var(--sev-low)";
    default:         return "var(--slate)";
  }
}

const INTENSITY: Record<Severity, number> = {
  critical: 1.0,
  high:     0.8,
  medium:   0.6,
  low:      0.4,
};

export function severityIntensity(severity: Severity | string): number {
  return INTENSITY[severity as Severity] ?? 0.4;
}

/**
 * Linear remap of `affectedUsers` against the set's min/max into the
 * [minR, maxR] radius range. Single source of truth shared between the
 * heatmap renderer and the diagnosis overlay so hover hit-targets line up
 * with the painted zones.
 */
export function computeZoneRadius(
  affectedUsers: number,
  allAffectedUsers: number[],
  minR = 80,
  maxR = 140,
): number {
  const min = Math.min(...allAffectedUsers);
  const max = Math.max(...allAffectedUsers);
  if (max === min) return (minR + maxR) / 2;
  const t = Math.min(1, Math.max(0, (affectedUsers - min) / (max - min)));
  return minR + t * (maxR - minR);
}

/**
 * CSS cubic-bezier easing as a JS function. Newton's method to invert
 * x(t) = control_t, then evaluate y at that t. Use the contract's
 * --ease-base = cubic-bezier(0.32, 0.72, 0, 1) for both the AI fly and the
 * scrubber jump, so the two motions feel like the same hand.
 */
export function cubicBezierEase(p1x: number, p1y: number, p2x: number, p2y: number) {
  return (t: number): number => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    const cx = 3 * p1x;
    const bx = 3 * (p2x - p1x) - cx;
    const ax = 1 - cx - bx;
    let x = t;
    for (let i = 0; i < 8; i++) {
      const xv = ((ax * x + bx) * x + cx) * x;
      const dx = (3 * ax * x + 2 * bx) * x + cx;
      if (Math.abs(dx) < 1e-6) break;
      x -= (xv - t) / dx;
      if (x < 0) x = 0;
      if (x > 1) x = 1;
    }
    const cy = 3 * p1y;
    const by = 3 * (p2y - p1y) - cy;
    const ay = 1 - cy - by;
    return ((ay * x + by) * x + cy) * x;
  };
}

/** "9800" -> "9.8k". Shared by TodaysPriority + FrictionCard. */
export function formatUsers(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return n.toString();
}

