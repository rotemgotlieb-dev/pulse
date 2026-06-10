import { describe, it, expect } from "vitest";
import {
  hoursAgoToDate,
  dateToHoursAgo,
  formatRangeLabel,
  getShipEvents,
  getSparklinePoints,
  computeIntensityDelta,
  SIGMA_HOURS,
  findActiveShipEvent,
  formatCompareLabel,
  formatCompareAnnouncement,
  peakDayToHoursAgo,
  compareEndpoints,
  formatSliderDate,
} from "@/lib/scrubberMetrics";
import type { Issue } from "@/lib/selectors";

// All helpers accept an optional `now` argument so tests are deterministic.
// We use 2026-06-09T12:00:00Z as the canonical "now" throughout.
const NOW = new Date("2026-06-09T12:00:00Z");

describe("hoursAgoToDate", () => {
  it("returns now when hoursAgo is 0", () => {
    const d = hoursAgoToDate(0, NOW);
    expect(d.toISOString()).toBe(NOW.toISOString());
  });
  it("subtracts the given hours from now", () => {
    const d = hoursAgoToDate(48, NOW);
    expect(d.toISOString()).toBe(new Date("2026-06-07T12:00:00Z").toISOString());
  });
  it("supports fractional hours", () => {
    const d = hoursAgoToDate(1.5, NOW);
    expect(d.toISOString()).toBe(new Date("2026-06-09T10:30:00Z").toISOString());
  });
});

describe("dateToHoursAgo", () => {
  it("returns 0 for now", () => {
    expect(dateToHoursAgo(NOW, NOW)).toBe(0);
  });
  it("returns positive hours for past dates", () => {
    const past = new Date("2026-06-07T12:00:00Z");
    expect(dateToHoursAgo(past, NOW)).toBe(48);
  });
  it("is the inverse of hoursAgoToDate", () => {
    const original = 72;
    expect(dateToHoursAgo(hoursAgoToDate(original, NOW), NOW)).toBe(original);
  });
});

describe("formatRangeLabel", () => {
  // Per project rules: no em dashes — uses an arrow ("→") as the range
  // separator. Also keeps to the comma-separated "Month Day" format.
  it("returns the range with arrow + window length for a 7-day window ending now", () => {
    const label = formatRangeLabel(168, 0, NOW);
    expect(label).toMatch(/→/);
    expect(label).toMatch(/7-day window/);
  });

  it("includes month + day for both ends of the range", () => {
    const label = formatRangeLabel(168, 0, NOW);
    expect(label).toContain("Jun 2");
    expect(label).toContain("Jun 9");
  });

  it("shows hours when window is <24h", () => {
    const label = formatRangeLabel(12, 0, NOW);
    expect(label).toMatch(/12-hour window/);
  });

  it("supports a window ending in the past (not at now)", () => {
    // Window ends 48h ago, lasts 24h => starts 72h ago, ends 48h ago
    const label = formatRangeLabel(24, 48, NOW);
    expect(label).toContain("Jun 6");
    expect(label).toContain("Jun 7");
  });
});

describe("getShipEvents", () => {
  it("returns a non-empty list of ship events with hoursAgo + label + issueId + impact", () => {
    const events = getShipEvents();
    expect(events.length).toBeGreaterThan(0);
    for (const e of events) {
      expect(typeof e.hoursAgo).toBe("number");
      expect(typeof e.label).toBe("string");
      expect(e.label.length).toBeGreaterThan(0);
      expect(e.hoursAgo).toBeGreaterThanOrEqual(0);
      expect(e.hoursAgo).toBeLessThanOrEqual(168);
      expect(typeof e.issueId).toBe("string");
      expect(e.issueId).toMatch(/^ISS-/);
      expect(typeof e.impact).toBe("string");
      expect(e.impact.length).toBeGreaterThan(0);
    }
  });
  it("returns ship events in chronological order (oldest first)", () => {
    const events = getShipEvents();
    for (let i = 1; i < events.length; i++) {
      expect(events[i].hoursAgo).toBeLessThanOrEqual(events[i - 1].hoursAgo);
    }
  });
});

describe("findActiveShipEvent", () => {
  it("returns null when no marker is within tolerance", () => {
    // 168h-ago is at the leftmost edge; ship events are at 144/96/48.
    // The nearest is 144 (24h away), tolerance default 18 -> miss.
    expect(findActiveShipEvent(168)).toBeNull();
  });
  it("returns the closest marker when within tolerance", () => {
    const evt = findActiveShipEvent(96);
    expect(evt).not.toBeNull();
    expect(evt?.issueId).toBe("ISS-011");
  });
  it("returns the closer of two equidistant candidates within tolerance", () => {
    // Midway between 48 and 96 = 72. With default tolerance 18, neither
    // is within range -> null. Sanity check that tolerance is exclusive.
    expect(findActiveShipEvent(72)).toBeNull();
    // Try 90 — 6h from 96, well within tolerance.
    const evt = findActiveShipEvent(90);
    expect(evt?.issueId).toBe("ISS-011");
  });
  it("respects an explicit tolerance argument", () => {
    // 168 is 24h from 144 — outside default 18 tolerance, but inside 30.
    const evt = findActiveShipEvent(168, 30);
    expect(evt?.issueId).toBe("ISS-001");
  });
});

// Helper to fabricate an issue at a given peakDayOffset (canonical track
// convention: 0 = oldest day, 6 = today)
function mkIssue(id: string, peakDayOffset: number, affected = 100): Issue {
  return {
    id,
    title: `issue ${id}`,
    severity: "high",
    page: "Task Board",
    component: "x",
    affectedUsers: affected,
    position: { x: 50, y: 50 },
    peakDayOffset,
  };
}

describe("peakDayToHoursAgo", () => {
  // THE canonical peakDayOffset → hours-ago mapping. peakDayOffset counts
  // FORWARD through the track (0 = oldest day, 6 = today), matching
  // HeatmapLayer's gaussian centers and the AI-fly scrubber jumps.
  it("maps today (offset 6) to 12 hours ago", () => {
    expect(peakDayToHoursAgo(6)).toBe(12);
  });
  it("maps the oldest track day (offset 0) to 156 hours ago", () => {
    expect(peakDayToHoursAgo(0)).toBe(156);
  });
  it("matches the HeatmapLayer mapping for every track day", () => {
    for (let off = 0; off <= 6; off++) {
      expect(peakDayToHoursAgo(off)).toBe((6 - off) * 24 + 12);
    }
  });
});

describe("getSparklinePoints", () => {
  it("returns 7 points for a 7-day (168h) window", () => {
    const points = getSparklinePoints([], 168);
    expect(points.length).toBe(7);
  });

  it("each point is a non-negative number", () => {
    const issues = [mkIssue("a", 0), mkIssue("b", 3), mkIssue("c", 3)];
    const points = getSparklinePoints(issues, 168);
    for (const p of points) {
      expect(p).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(p)).toBe(true);
    }
  });

  it("counts issues at the correct day offset", () => {
    const issues = [mkIssue("a", 2), mkIssue("b", 2), mkIssue("c", 5)];
    const points = getSparklinePoints(issues, 168);
    // points[0] = oldest day ... points[6] = today. peakDayOffset counts
    // the SAME direction (0 = oldest, 6 = today), so for a 7-day window
    // the output index equals the offset.
    // 2 issues at day offset 2 => points[2] should be 2
    // 1 issue at day offset 5 => points[5] should be 1
    expect(points[2]).toBe(2);
    expect(points[5]).toBe(1);
  });

  it("puts recent peaks on the right (today) side of the sparkline", () => {
    // Regression guard for the inverted-axis bug: an issue peaking TODAY
    // (offset 6) must land in the LAST point, never the first.
    const points = getSparklinePoints([mkIssue("today", 6)], 168);
    expect(points[6]).toBe(1);
    expect(points[0]).toBe(0);
  });
});

describe("computeIntensityDelta", () => {
  // The badge reports the percent difference between the heatmap
  // intensity at the playhead (same gaussian the canvas renders,
  // sigma = SIGMA_HOURS) and the WINDOW AVERAGE intensity — a stable
  // reference that cannot degenerate to a near-zero denominator.
  it("exports the canvas gaussian width", () => {
    expect(SIGMA_HOURS).toBe(18);
  });

  it("returns flat with 0 percent when there are no issues", () => {
    expect(computeIntensityDelta([], 0, 168)).toEqual({
      percent: 0,
      direction: "flat",
    });
  });

  it("reads above the week average when the playhead sits on a peak", () => {
    const issues = [mkIssue("a", 0)];
    const delta = computeIntensityDelta(issues, 156, 168);
    expect(delta.direction).toBe("up");
    expect(delta.percent).toBeGreaterThan(0);
  });

  it("reads below the week average when the playhead is far from every peak", () => {
    const issues = [mkIssue("a", 0)];
    const delta = computeIntensityDelta(issues, 0, 168);
    expect(delta.direction).toBe("down");
    expect(delta.percent).toBeLessThan(0);
  });

  it("stays in a gauge-plausible range even with peaks clustered at one edge", () => {
    // Regression guard for the "+966%" reading: six issues peaking
    // today, playhead at now. Against the week average the reading must
    // stay within a couple hundred percent, not a four-digit number.
    const issues = [0, 6, 6, 6, 6, 6, 6].map((off, i) => mkIssue(String(i), off));
    const delta = computeIntensityDelta(issues, 0, 168);
    expect(delta.direction).toBe("up");
    expect(Math.abs(delta.percent)).toBeLessThan(300);
  });
});

describe("formatCompareLabel", () => {
  // Pass 3: header label while compare mode is on. Short month form to
  // match formatRangeLabel's visual register. "vs" separator, no em dash.
  it("formats older vs newer as short dates", () => {
    // older = 144h ago (Jun 3), newer = 0h ago (Jun 9)
    expect(formatCompareLabel(144, 0, NOW)).toBe("Jun 3 vs Jun 9");
  });

  it("spans month boundaries correctly", () => {
    // 240h = 10 days ago → May 30
    expect(formatCompareLabel(240, 0, NOW)).toBe("May 30 vs Jun 9");
  });
});

describe("formatCompareAnnouncement", () => {
  // Pass 3: aria-live announcement on compare-mode entry. Full month
  // names read better through a screen reader than abbreviations.
  it("announces both dates and the changed-zone count", () => {
    expect(formatCompareAnnouncement(144, 0, 4, NOW)).toBe(
      "Compare mode on. Comparing June 3 to June 9. 4 friction zones changed.",
    );
  });

  it("uses singular phrasing for exactly one change", () => {
    expect(formatCompareAnnouncement(144, 0, 1, NOW)).toBe(
      "Compare mode on. Comparing June 3 to June 9. 1 friction zone changed.",
    );
  });

  it("uses 'No friction zones changed.' for zero changes", () => {
    expect(formatCompareAnnouncement(144, 0, 0, NOW)).toBe(
      "Compare mode on. Comparing June 3 to June 9. No friction zones changed.",
    );
  });
});

describe("compareEndpoints", () => {
  it("orders two positions chronologically regardless of argument order", () => {
    expect(compareEndpoints(0, 96)).toEqual({
      olderHoursAgo: 96,
      newerHoursAgo: 0,
    });
    expect(compareEndpoints(96, 0)).toEqual({
      olderHoursAgo: 96,
      newerHoursAgo: 0,
    });
  });
  it("handles equal positions", () => {
    expect(compareEndpoints(24, 24)).toEqual({
      olderHoursAgo: 24,
      newerHoursAgo: 24,
    });
  });
});

describe("formatSliderDate", () => {
  // aria-valuetext for the thumbs. Must be UTC-based like the visible
  // labels so a thumb never announces a different calendar day than the
  // header shows.
  it("formats a full UTC date", () => {
    expect(formatSliderDate(0, NOW)).toBe("June 9, 2026");
  });
  it("agrees with the UTC day the header labels use near midnight UTC", () => {
    // 11 hours before 2026-06-09T12:00Z is 2026-06-09T01:00Z — still
    // June 9 in UTC even though it is June 8 in e.g. UTC-7.
    expect(formatSliderDate(11, NOW)).toBe("June 9, 2026");
  });
});
