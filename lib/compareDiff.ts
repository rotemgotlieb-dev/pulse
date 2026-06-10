/**
 * compareDiff — pure helper that powers the Pass 3 ComparePanel.
 *
 * Given the issue dataset and two playhead positions (the newer window's
 * end and the older window's end, both in hours-ago), returns a per-issue
 * diff classified as:
 *
 *   - "appeared"  : peaks inside the newer window only (friction the
 *                   newer moment has that the older one did not)
 *   - "resolved"  : peaks inside the older window only (was firing then,
 *                   not now — the design improved)
 *   - "unchanged" : peaks inside both windows (issue persists)
 *
 * A "window" is a band CENTERED on the playhead: |peak - playhead| <=
 * windowHours / 2. The canvas renders a zone's intensity as a symmetric
 * gaussian around its peak (HeatmapLayer, σ = 18 h), so a zone is
 * visibly distinct from the 0.15 intensity floor for roughly ±30 h
 * around its peak — hence the 60 h default band. A one-sided lookback
 * (this module's first draft) misclassified zones the canvas visibly
 * shows: a zone peaking 36 h ago read as "new" at the newer playhead
 * while blazing at the older one.
 *
 * Peak times come from the canonical peakDayToHoursAgo mapping
 * (peakDayOffset 0 = oldest track day, 6 = today). Do NOT compare
 * peakDayOffset against hours-ago values directly; that inversion is
 * exactly the bug this module shipped with.
 *
 * Per the adversarial cognitive-load critique the unified diff list
 * replaces a canvas split — keeps the primary diagnostic surface whole
 * and gives screen reader users a first-class text-equivalent of the
 * "what changed" question.
 */

import type { Issue } from "@/lib/selectors";
import { peakDayToHoursAgo } from "@/lib/scrubberMetrics";

/**
 * Default band width. ±30 h around the playhead is where a typical
 * zone's gaussian bloom (base intensity 0.55-1.0, σ = 18 h) stays above
 * the canvas's 0.15 render floor — "present" here means "visibly firing
 * on the canvas at that moment".
 */
export const COMPARE_WINDOW_HOURS = 60;

export type CompareDirection = "appeared" | "resolved" | "unchanged";

export type CompareDiffRow = {
  issue: Issue;
  direction: CompareDirection;
  /** Human-readable summary shown in the row. */
  label: string;
};

function inWindow(
  peakHoursAgo: number,
  playheadHoursAgo: number,
  windowHours: number,
): boolean {
  return Math.abs(peakHoursAgo - playheadHoursAgo) <= windowHours / 2;
}

const DIRECTION_ORDER: Record<CompareDirection, number> = {
  appeared: 0,
  resolved: 1,
  unchanged: 2,
};

const LABEL_FOR: Record<CompareDirection, string> = {
  appeared: "new this window",
  resolved: "no longer firing",
  unchanged: "still present",
};

export function computeCompareDiff(
  issues: Issue[],
  newerHoursAgo: number,
  olderHoursAgo: number,
  windowHours = COMPARE_WINDOW_HOURS,
): CompareDiffRow[] {
  const rows: CompareDiffRow[] = [];
  for (const issue of issues) {
    if (typeof issue.peakDayOffset !== "number") continue;
    const peakH = peakDayToHoursAgo(issue.peakDayOffset);
    const inNewer = inWindow(peakH, newerHoursAgo, windowHours);
    const inOlder = inWindow(peakH, olderHoursAgo, windowHours);

    let direction: CompareDirection | null = null;
    if (inNewer && !inOlder) direction = "appeared";
    else if (!inNewer && inOlder) direction = "resolved";
    else if (inNewer && inOlder) direction = "unchanged";

    if (direction === null) continue;
    rows.push({
      issue,
      direction,
      label: LABEL_FOR[direction],
    });
  }

  rows.sort(
    (a, b) => DIRECTION_ORDER[a.direction] - DIRECTION_ORDER[b.direction],
  );

  return rows;
}

export type CompareCounts = Record<CompareDirection, number>;

/**
 * Tallies diff rows by direction. Powers the ComparePanel header summary
 * ("2 new · 1 resolved · 3 unchanged") and the aria-live changed-count
 * (appeared + resolved).
 */
export function countCompareDirections(rows: CompareDiffRow[]): CompareCounts {
  const counts: CompareCounts = { appeared: 0, resolved: 0, unchanged: 0 };
  for (const row of rows) counts[row.direction] += 1;
  return counts;
}
