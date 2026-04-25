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

export function getSeverityColor(severity: string) {
  switch (severity) {
    case "critical":
      return "var(--critical)";
    case "high":
      return "var(--warning)";
    case "medium":
      return "var(--info)";
    case "low":
      return "var(--text-tertiary)";
    default:
      return "var(--text-secondary)";
  }
}

export function getSeverityBg(severity: string) {
  switch (severity) {
    case "critical":
      return "var(--critical-dim)";
    case "high":
      return "var(--warning-dim)";
    case "medium":
      return "var(--info-dim)";
    case "low":
      return "rgba(85, 85, 106, 0.1)";
    default:
      return "transparent";
  }
}

export function getScoreColor(score: number): string {
  if (score >= 80) return "var(--accent)";
  if (score >= 60) return "var(--warning)";
  return "var(--critical)";
}
