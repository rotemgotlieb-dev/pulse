/**
 * scrubberMetrics — pure helpers for the HeroScrubber instrument.
 *
 * Everything in this module accepts an optional `now` argument so the
 * scrubber's date math is deterministic in tests. Time is modeled as
 * "hours ago" scalars (0 = now, 168 = 7 days ago) since the existing
 * scrubber state machine and AI fly logic already use that vocabulary.
 *
 * No external date-library dependency in Pass 1 (date-fns IS installed
 * but the formatting we need is small enough to keep inline so the
 * module stays trivially tree-shakable and readable).
 */

import type { Issue } from "@/lib/selectors";
import { severityIntensity } from "@/lib/utils";

const MS_PER_HOUR = 60 * 60 * 1000;
const HOURS_PER_DAY = 24;

/* ──────────────────────────────────────────────────────────────────────── */
/*  Date <-> "hours ago" conversions                                         */
/* ──────────────────────────────────────────────────────────────────────── */

export function hoursAgoToDate(hours: number, now: Date = new Date()): Date {
  return new Date(now.getTime() - hours * MS_PER_HOUR);
}

export function dateToHoursAgo(date: Date, now: Date = new Date()): number {
  return (now.getTime() - date.getTime()) / MS_PER_HOUR;
}

/** Days on the scrubber track (the product's 7-day data model). */
export const TRACK_DAYS = 7;

/** Track length in hours — single source for every 168 that used to be
 *  re-derived locally (HeroScrubber, useCompareState, compareDiff). */
export const TRACK_HOURS = TRACK_DAYS * HOURS_PER_DAY;

/**
 * THE canonical `peakDayOffset` → hours-ago mapping.
 *
 * `peakDayOffset` counts FORWARD through the track: 0 = oldest day
 * (6 days ago), 6 = today. Each peak is centered at noon of its day,
 * matching HeatmapLayer's gaussian centers and the AI-fly scrubber
 * jumps. Every consumer of `peakDayOffset` that needs time math MUST
 * go through this function — two helpers shipped with the convention
 * inverted because they each re-derived it locally.
 */
export function peakDayToHoursAgo(peakDayOffset: number): number {
  return (TRACK_DAYS - 1 - peakDayOffset) * HOURS_PER_DAY + 12;
}

/* ──────────────────────────────────────────────────────────────────────── */
/*  Range label                                                              */
/* ──────────────────────────────────────────────────────────────────────── */

const MONTH_ABBR = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function shortDate(d: Date): string {
  return `${MONTH_ABBR[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

/**
 * "Jun 2 → Jun 9 · 7-day window"
 *
 * - `windowHours`: length of the selected window in hours
 * - `endHoursAgo`: how many hours ago the window ends (0 = now)
 *
 * Uses an arrow (→) as the range separator instead of an em dash (project
 * standing rule: no em dashes in user-facing strings).
 */
export function formatRangeLabel(
  windowHours: number,
  endHoursAgo: number,
  now: Date = new Date(),
): string {
  const endDate = hoursAgoToDate(endHoursAgo, now);
  const startDate = hoursAgoToDate(endHoursAgo + windowHours, now);
  const noun =
    windowHours >= HOURS_PER_DAY
      ? `${Math.round(windowHours / HOURS_PER_DAY)}-day window`
      : `${Math.round(windowHours)}-hour window`;
  return `${shortDate(startDate)} → ${shortDate(endDate)} · ${noun}`;
}

/* ──────────────────────────────────────────────────────────────────────── */
/*  Compare-mode labels (Pass 3)                                             */
/* ──────────────────────────────────────────────────────────────────────── */

const MONTH_FULL = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function longDate(d: Date): string {
  return `${MONTH_FULL[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

export type CompareEndpoints = {
  olderHoursAgo: number;
  newerHoursAgo: number;
};

/**
 * Orders two playhead positions chronologically. The thumbs may cross
 * freely while dragging, so every consumer that cares about direction
 * (diff classification, labels, announcements) derives older/newer here
 * instead of re-implementing the min/max swap.
 */
export function compareEndpoints(a: number, b: number): CompareEndpoints {
  return {
    olderHoursAgo: Math.max(a, b),
    newerHoursAgo: Math.min(a, b),
  };
}

/**
 * "June 9, 2026" — aria-valuetext for the scrubber thumbs. UTC-based
 * like every visible label (shortDate/longDate), so the date a thumb
 * announces always matches the date the header shows.
 */
export function formatSliderDate(
  hoursAgo: number,
  now: Date = new Date(),
): string {
  const d = hoursAgoToDate(hoursAgo, now);
  return `${MONTH_FULL[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

/**
 * "Jun 3 vs Jun 9" — the scrubber header label while compare mode is on.
 * Older endpoint reads first so the comparison scans chronologically.
 */
export function formatCompareLabel(
  olderHoursAgo: number,
  newerHoursAgo: number,
  now: Date = new Date(),
): string {
  const older = hoursAgoToDate(olderHoursAgo, now);
  const newer = hoursAgoToDate(newerHoursAgo, now);
  return `${shortDate(older)} vs ${shortDate(newer)}`;
}

/**
 * aria-live announcement on compare-mode entry, per the Pass 3 spec:
 * "Compare mode on. Comparing June 3 to June 9. 4 friction zones changed."
 *
 * Full month names because abbreviations read poorly through screen
 * readers ("Jun" is announced as a name, not a month).
 */
export function formatCompareAnnouncement(
  olderHoursAgo: number,
  newerHoursAgo: number,
  changedCount: number,
  now: Date = new Date(),
): string {
  const older = longDate(hoursAgoToDate(olderHoursAgo, now));
  const newer = longDate(hoursAgoToDate(newerHoursAgo, now));
  const tail =
    changedCount === 0
      ? "No friction zones changed."
      : changedCount === 1
        ? "1 friction zone changed."
        : `${changedCount} friction zones changed.`;
  return `Compare mode on. Comparing ${older} to ${newer}. ${tail}`;
}

/* ──────────────────────────────────────────────────────────────────────── */
/*  Ship events (mocked — fixed positions on the 168h track)                 */
/* ──────────────────────────────────────────────────────────────────────── */

export type ShipEvent = {
  hoursAgo: number;
  label: string;
  /** Issue id whose fix shipped at this moment. References data/issues.json
   *  + data/fix-previews.json so the Pass 2 FixPreviewSlot can pull the
   *  diff snippet + impact delta without prop-drilling. */
  issueId: string;
  /** Human-readable impact summary shown in the fix slot. */
  impact: string;
};

/**
 * Mock ship events that mark "we shipped a fix here" on the scrubber track.
 * Returned in CHRONOLOGICAL order (oldest first → newest last) so the test
 * ordering invariant + the SVG render path can iterate left → right.
 *
 * Fixed positions are intentional for portfolio demo: a portfolio visitor
 * scrubs the timeline and sees the markers land at the same moments the
 * fix-preview slot in Pass 2 lights up.
 *
 * Each event maps to a real issue id so the FixPreviewSlot can hydrate
 * its diff snippet from data/fix-previews.json deterministically.
 */
export function getShipEvents(): ShipEvent[] {
  return [
    {
      hoursAgo: 144,
      label: "Submit button contrast fix",
      issueId: "ISS-001",
      impact: "rage clicks −71%",
    },
    {
      hoursAgo: 96,
      label: "Widget layout persistence fix",
      issueId: "ISS-011",
      impact: "dead clicks −41%",
    },
    {
      hoursAgo: 48,
      label: "Toggle switch label affordance",
      issueId: "ISS-010",
      impact: "dead clicks −58%",
    },
  ];
}

/**
 * Given the current scrubber position, returns the ship event whose
 * hoursAgo is closest to (and within `tolerance` of) the thumb. Used by
 * the FixPreviewSlot to decide which fix to surface as the thumb passes
 * over a marker. Returns null if no marker is within range.
 */
export function findActiveShipEvent(
  hoursAgo: number,
  tolerance = 18,
): ShipEvent | null {
  let best: ShipEvent | null = null;
  let bestDist = Infinity;
  for (const evt of getShipEvents()) {
    const dist = Math.abs(evt.hoursAgo - hoursAgo);
    if (dist <= tolerance && dist < bestDist) {
      best = evt;
      bestDist = dist;
    }
  }
  return best;
}

/* ──────────────────────────────────────────────────────────────────────── */
/*  Sparkline points                                                         */
/* ──────────────────────────────────────────────────────────────────────── */

/**
 * Returns one value per day for the visible window. Each value is the
 * count of issues whose peakDayOffset falls on that day.
 *
 * Output is ordered OLDEST → NEWEST so the SVG x-axis can map directly.
 * (points[0] = farthest day in window, points[N-1] = nearest day.)
 */
export function getSparklinePoints(
  issues: Issue[],
  windowHours: number,
): number[] {
  const days = Math.max(1, Math.round(windowHours / HOURS_PER_DAY));
  const counts = new Array<number>(days).fill(0);
  for (const issue of issues) {
    if (typeof issue.peakDayOffset !== "number") continue;
    // Canonical mapping: days-ago of the peak (0 = today's bucket).
    const daysAgo = Math.floor(
      peakDayToHoursAgo(issue.peakDayOffset) / HOURS_PER_DAY,
    );
    if (daysAgo < 0 || daysAgo >= days) continue;
    // Output index: 0 = oldest day, days-1 = today.
    counts[days - 1 - daysAgo] += 1;
  }
  return counts;
}

/* ──────────────────────────────────────────────────────────────────────── */
/*  Window health delta                                                      */
/* ──────────────────────────────────────────────────────────────────────── */

/** Gaussian width of a zone's time bloom — THE canvas constant
 *  (HeatmapLayer imports it from here so the two can never drift). */
export const SIGMA_HOURS = 18;

export type IntensityDelta = {
  /** Signed percent difference vs the window-average intensity. Positive = more friction. */
  percent: number;
  direction: "up" | "down" | "flat";
};

function totalIntensityAt(issues: Issue[], hoursAgo: number): number {
  let sum = 0;
  for (const issue of issues) {
    if (typeof issue.peakDayOffset !== "number") continue;
    const diff = peakDayToHoursAgo(issue.peakDayOffset) - hoursAgo;
    sum +=
      severityIntensity(issue.severity) *
      Math.exp(-(diff * diff) / (2 * SIGMA_HOURS * SIGMA_HOURS));
  }
  return sum;
}

/** Sampling step for the window-average intensity (12 h = half-day). */
const MEAN_SAMPLE_HOURS = 12;

/**
 * Percent difference between the heatmap intensity at the playhead and
 * the WINDOW AVERAGE intensity (spec lock #2's Δ-intensity badge,
 * reference adjusted): positive = this moment is hotter than the week's
 * norm (direction "up" = worse, coral); negative = cooler (direction
 * "down" = better, teal). Uses the exact gaussian the canvas renders.
 *
 * The spec's original reference ("the start of the window") degenerates
 * when no peaks sit near the oldest edge — the near-zero denominator
 * produced readings like "+966%", which reads as a broken gauge. The
 * window mean is stable whenever any issues exist and answers the
 * persona's actual question: "is this moment better or worse than my
 * week's baseline?"
 */
export function computeIntensityDelta(
  issues: Issue[],
  currentTime: number,
  windowHours: number,
): IntensityDelta {
  const here = totalIntensityAt(issues, currentTime);
  let sum = 0;
  let samples = 0;
  for (let t = 0; t <= windowHours; t += MEAN_SAMPLE_HOURS) {
    sum += totalIntensityAt(issues, t);
    samples += 1;
  }
  const mean = samples > 0 ? sum / samples : 0;
  if (mean <= 1e-9) return { percent: 0, direction: "flat" };
  const percent = Math.round(((here - mean) / mean) * 100);
  if (percent === 0) return { percent: 0, direction: "flat" };
  return { percent, direction: percent > 0 ? "up" : "down" };
}
