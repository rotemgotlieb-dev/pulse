import clsx, { ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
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
