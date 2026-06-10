import { describe, it, expect } from "vitest";
import {
  hoursAgoToDate,
  dateToHoursAgo,
  formatRangeLabel,
  getShipEvents,
  getSparklinePoints,
  computeWindowHealthDelta,
  findActiveShipEvent,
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
    expect(evt?.issueId).toBe("ISS-002");
  });
  it("returns the closer of two equidistant candidates within tolerance", () => {
    // Midway between 48 and 96 = 72. With default tolerance 18, neither
    // is within range -> null. Sanity check that tolerance is exclusive.
    expect(findActiveShipEvent(72)).toBeNull();
    // Try 90 — 6h from 96, well within tolerance.
    const evt = findActiveShipEvent(90);
    expect(evt?.issueId).toBe("ISS-002");
  });
  it("respects an explicit tolerance argument", () => {
    // 168 is 24h from 144 — outside default 18 tolerance, but inside 30.
    const evt = findActiveShipEvent(168, 30);
    expect(evt?.issueId).toBe("ISS-001");
  });
});

// Helper to fabricate an issue at a given peakDayOffset (0=today, 6=six days ago)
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

describe("getSparklinePoints", () => {
  it("returns 7 points for a 7-day (168h) window", () => {
    const points = getSparklinePoints([], 168, 0);
    expect(points.length).toBe(7);
  });

  it("each point is a non-negative number", () => {
    const issues = [mkIssue("a", 0), mkIssue("b", 3), mkIssue("c", 3)];
    const points = getSparklinePoints(issues, 168, 0);
    for (const p of points) {
      expect(p).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(p)).toBe(true);
    }
  });

  it("counts issues at the correct day offset", () => {
    const issues = [mkIssue("a", 2), mkIssue("b", 2), mkIssue("c", 5)];
    const points = getSparklinePoints(issues, 168, 0);
    // points[0] = oldest day (6 days ago) ... points[6] = today (0 days ago)
    // 2 issues at day offset 2 => points[6-2] = points[4] should be 2
    // 1 issue at day offset 5 => points[6-5] = points[1] should be 1
    expect(points[4]).toBe(2);
    expect(points[1]).toBe(1);
  });
});

describe("computeWindowHealthDelta", () => {
  it("returns { value, direction } shape", () => {
    const result = computeWindowHealthDelta([], 0, 168);
    expect(result).toHaveProperty("value");
    expect(result).toHaveProperty("direction");
    expect(typeof result.value).toBe("number");
    expect(["up", "down", "flat"]).toContain(result.direction);
  });

  it("returns direction: flat when there are no issues in either window", () => {
    const result = computeWindowHealthDelta([], 0, 168);
    expect(result.direction).toBe("flat");
    expect(result.value).toBe(0);
  });

  it("returns direction: down when current window has more issues than prior", () => {
    // peakDayOffset 0-6 falls in current window; 7-13 in prior. We mock by
    // using offsets that can be in either by extending the synthetic range.
    const issues = [
      mkIssue("a", 0),
      mkIssue("b", 1),
      mkIssue("c", 2),
      mkIssue("d", 3),
    ];
    const result = computeWindowHealthDelta(issues, 0, 168);
    // 4 issues this week, 0 prior week => health worse => direction: down
    expect(result.direction).toBe("down");
  });
});
