/**
 * relatedIssues — pure function that computes the "connected issues"
 * for the Connected-Issues panel (Pass 4 of the instrument upgrade).
 *
 * Relationship scoring is deliberately simple and deterministic so the
 * panel always shows the same ordering for the same inputs (important
 * for a portfolio piece where reviewers may click between issues
 * repeatedly).
 *
 * Score per signal:
 *  - shared component   +3   ("shares <component>")
 *  - shared page        +2   ("same page")
 *  - shared severity    +1   ("same severity")
 *  - shared fix tier    +1   ("same fix approach")
 *
 * Issues with score 0 are dropped — a connected-issues panel should
 * never include random unrelated issues. The label is the highest-
 * scoring signal; ties prefer the more specific signal (component >
 * page > fix > severity).
 *
 * Caps results at 5 rows (research showed list outperforms graph below
 * ~20 nodes; we chose 5 because each row is 32 px tall and we have
 * limited panel real estate).
 */

import type { Issue } from "@/lib/selectors";

export type RelatedIssue = {
  issue: Issue;
  score: number;
  /** Human-readable explanation of why this is related. */
  relationship: string;
};

const MAX_RESULTS = 5;

export function getRelatedIssues(
  targetId: string,
  issues: Issue[],
): RelatedIssue[] {
  const target = issues.find((i) => i.id === targetId);
  if (!target) return [];

  const scored: RelatedIssue[] = [];
  for (const candidate of issues) {
    if (candidate.id === targetId) continue;

    let score = 0;
    let label: string | null = null;

    // Component is the most specific signal — same component means the
    // fix in one place is likely to inform the fix in the other.
    if (candidate.component === target.component) {
      score += 3;
      label = `shares ${target.component}`;
    }

    // Page is the second-most-specific signal — users encounter both
    // issues in the same screen, so improvements compound.
    if (candidate.page === target.page) {
      score += 2;
      if (!label) label = "same page";
    }

    // Same fix tier means both can be addressed with the same approach.
    if (
      target.fix?.tier &&
      candidate.fix?.tier &&
      candidate.fix.tier === target.fix.tier
    ) {
      score += 1;
      if (!label) label = "same fix approach";
    }

    // Severity is the weakest signal — it just means "both important",
    // not "both connected" — so it serves as a tiebreaker.
    if (candidate.severity === target.severity) {
      score += 1;
      if (!label) label = "same severity";
    }

    if (score > 0 && label) {
      scored.push({ issue: candidate, score, relationship: label });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    // Stable secondary sort — preserves dataset order on ties.
    return 0;
  });
  return scored.slice(0, MAX_RESULTS);
}
