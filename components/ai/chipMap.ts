import issuesData from "@/data/issues.json";

export type ChipAction =
  | { kind: "fly"; issueId: string }
  | { kind: "toast"; message: string };

type Issue = {
  id: string;
  page: string;
  severity: "critical" | "high" | "medium" | "low";
  affectedUsers: number;
  trend: number;
};

const SEVERITY_RANK: Record<Issue["severity"], number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

function taskBoardIssues(): Issue[] {
  return (issuesData as Issue[]).filter((i) => i.page === "Task Board");
}

function worstIssueId(): string {
  // Highest severity, then most affected users.
  const sorted = [...taskBoardIssues()].sort((a, b) => {
    const s = SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
    return s !== 0 ? s : b.affectedUsers - a.affectedUsers;
  });
  return sorted[0]!.id;
}

function mostDegradedIssueId(): string {
  // Largest positive trend value.
  const sorted = [...taskBoardIssues()].sort((a, b) => b.trend - a.trend);
  return sorted[0]!.id;
}

/**
 * Hardcoded chip → action map. Resolves issue ids at module load from the
 * data — keeps the chips honest if a new issue overtakes the current "worst".
 */
export const CHIP_MAP: Record<string, ChipAction> = {
  "Worst issue right now": { kind: "fly", issueId: worstIssueId() },
  "What degraded this week?": { kind: "fly", issueId: mostDegradedIssueId() },
  "Show me the fix for the date picker": { kind: "toast", message: "Coming soon" },
};

/** Free-text submission also deferred. */
export const FREE_TEXT_FALLBACK: ChipAction = {
  kind: "toast",
  message: "Coming soon",
};
