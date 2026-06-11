import type { Issue, Severity } from "@/lib/selectors";
import { parseRecentSpike } from "@/lib/parseRecentSpike";

const SEVERITY_WEIGHT: Record<Severity, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

function priorityScore(issue: Issue): number {
  const sev = SEVERITY_WEIGHT[issue.severity] ?? 0;
  const spike = parseRecentSpike(issue.evidence?.recentSpike ?? "") ?? 0;
  // Negative spikes (projected after fix) do not add weight — fixed issues
  // should not keep resurfacing per spec lock M1.
  const positiveSpike = Math.max(0, spike);
  return sev * 1000 + positiveSpike;
}

export function getTopIssue(issues: Issue[]): Issue | null {
  if (issues.length === 0) return null;
  return issues.reduce((best, candidate) =>
    priorityScore(candidate) > priorityScore(best) ? candidate : best,
  );
}

/**
 * Returns the issue Pulse promotes to the "Today's Priority" strip, or null
 * when no critical/high open issues exist (empty state per spec lock M19).
 */
export function getTodaysPriority(issues: Issue[]): Issue | null {
  const eligible = issues.filter(
    (i) =>
      (i.status === undefined || i.status === "open") &&
      (i.severity === "critical" || i.severity === "high"),
  );
  return getTopIssue(eligible);
}
