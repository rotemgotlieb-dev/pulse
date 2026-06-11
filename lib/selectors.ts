import { PAGES, type Page } from "@/lib/pages";
import { parseRecentSpike } from "@/lib/parseRecentSpike";

export type Severity = "critical" | "high" | "medium" | "low";

export type IssueStatus = "open" | "monitoring" | "resolved";

export type Issue = {
  id: string;
  title: string;
  severity: Severity;
  /** Lifecycle state. Selectors that promise "open" issues (priority
   *  strip, tab severity dots) must filter on it. */
  status?: IssueStatus;
  page: Page | string;
  component: string;
  affectedUsers: number;
  position: { x: number; y: number };
  peakDayOffset: number;
  evidence?: {
    recentSpike: string;
    affectedSessions: string;
    topSegment: string;
  };
  projectedEvidence?: {
    recentSpike: string;
    affectedSessions: string;
    topSegment: string;
  };
  fix?: {
    tier: "rich" | "simple" | "none";
  };
};

const SEVERITY_WEIGHT: Record<Severity, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export type PageSummary = {
  name: Page;
  maxSeverity: Severity | null;
  count: number;
};

export function getPageSummary(page: Page, issues: Issue[]): PageSummary {
  // Spec § Page tabs row: the severity dot comes from the highest-severity
  // OPEN issue; monitoring/resolved issues neither color nor count the tab.
  const onPage = issues.filter(
    (i) => i.page === page && (i.status === undefined || i.status === "open"),
  );
  if (onPage.length === 0) {
    return { name: page, maxSeverity: null, count: 0 };
  }
  const maxSeverity = onPage.reduce<Severity>(
    (max, i) =>
      SEVERITY_WEIGHT[i.severity] > SEVERITY_WEIGHT[max] ? i.severity : max,
    "low",
  );
  return { name: page, maxSeverity, count: onPage.length };
}

/**
 * Sort precedence per spec lock B6:
 *   1. Severity descending (critical > high > medium > low > none)
 *   2. Issue count descending
 *   3. Alphabetical page name
 * When all pages have zero issues, falls back to declared PAGES order.
 */
export function getPagesSortedBySeverity(issues: Issue[]): PageSummary[] {
  const summaries = PAGES.map((p) => getPageSummary(p, issues));
  const allEmpty = summaries.every((s) => s.count === 0);
  if (allEmpty) return summaries;

  return [...summaries].sort((a, b) => {
    const aWeight = a.maxSeverity ? SEVERITY_WEIGHT[a.maxSeverity] : 0;
    const bWeight = b.maxSeverity ? SEVERITY_WEIGHT[b.maxSeverity] : 0;
    if (bWeight !== aWeight) return bWeight - aWeight;
    if (b.count !== a.count) return b.count - a.count;
    return a.name.localeCompare(b.name);
  });
}

export type WeeklyChanges = {
  regressions: Issue[];
  wins: Issue[];
};

const CHANGE_THRESHOLD = 5;

/**
 * Splits issues into "regressions" (positive delta) and "wins" (negative
 * delta), filtered to |delta| >= 5. Each side sorted by abs delta descending.
 * Null deltas (malformed recentSpike) excluded entirely per spec lock M17.
 */
export function getWeeklyChanges(issues: Issue[]): WeeklyChanges {
  const withDelta = issues
    .map((i) => ({
      issue: i,
      delta: parseRecentSpike(i.evidence?.recentSpike ?? ""),
    }))
    .filter((x): x is { issue: Issue; delta: number } => x.delta !== null)
    .filter((x) => Math.abs(x.delta) >= CHANGE_THRESHOLD);

  const regressions = withDelta
    .filter((x) => x.delta > 0)
    .sort((a, b) => b.delta - a.delta)
    .map((x) => x.issue);

  const wins = withDelta
    .filter((x) => x.delta < 0)
    .sort((a, b) => a.delta - b.delta)
    .map((x) => x.issue);

  return { regressions, wins };
}

/**
 * Mobile what-changed: top N rows ranked across both directions by absolute
 * delta magnitude. Used by MobileHome at viewport <= 768px per spec lock #3.
 */
export function getWeeklyChangesInterleaved(
  issues: Issue[],
  n: number,
): Issue[] {
  const withDelta = issues
    .map((i) => ({
      issue: i,
      delta: parseRecentSpike(i.evidence?.recentSpike ?? ""),
    }))
    .filter((x): x is { issue: Issue; delta: number } => x.delta !== null)
    .filter((x) => Math.abs(x.delta) >= CHANGE_THRESHOLD);

  return withDelta
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, n)
    .map((x) => x.issue);
}
