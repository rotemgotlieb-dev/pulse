import { describe, it, expect } from "vitest";
import {
  COMPARE_WINDOW_HOURS,
  computeCompareDiff,
  countCompareDirections,
} from "@/lib/compareDiff";
import type { Issue } from "@/lib/selectors";

// peakDayOffset uses the canonical track convention (HeatmapLayer):
// 0 = oldest day (peak 156h ago), 6 = today (peak 12h ago).
// Windows are CENTERED on each playhead: 60h window = peak within ±30h.
// Quick reference:
//   offset 6 → 12h   offset 5 → 36h   offset 4 → 60h
//   offset 3 → 84h   offset 2 → 108h  offset 1 → 132h  offset 0 → 156h

function mkIssue(partial: Partial<Issue> & { id: string }): Issue {
  return {
    id: partial.id,
    title: partial.title ?? `Issue ${partial.id}`,
    severity: partial.severity ?? "medium",
    page: partial.page ?? "Task Board",
    component: partial.component ?? "Button",
    affectedUsers: partial.affectedUsers ?? 100,
    position: partial.position ?? { x: 50, y: 50 },
    peakDayOffset: partial.peakDayOffset ?? 3,
  };
}

describe("computeCompareDiff", () => {
  it("returns an empty list when the issues array is empty", () => {
    const out = computeCompareDiff([], 0, 96);
    expect(out).toEqual([]);
  });

  it("classifies newer-window-only issues as appeared, older-only as resolved", () => {
    // Newer playhead 0h ± 30h => [.., 30]: offset 6 (12h).
    // Older playhead 96h ± 30h => [66, 126]: offset 3 (84h).
    const issues = [
      mkIssue({ id: "OLD-ONLY", peakDayOffset: 3 }),
      mkIssue({ id: "NEW-ONLY", peakDayOffset: 6 }),
    ];
    const out = computeCompareDiff(issues, 0, 96, 60);
    expect(out.find((r) => r.issue.id === "OLD-ONLY")?.direction).toBe(
      "resolved",
    );
    expect(out.find((r) => r.issue.id === "NEW-ONLY")?.direction).toBe(
      "appeared",
    );
  });

  it("flags issues present in BOTH windows as 'unchanged'", () => {
    // Playheads 24h and 48h with ±30h bands overlap on [18, 54]:
    // offset 5 (36h) sits in both.
    const issues = [mkIssue({ id: "PERSIST", peakDayOffset: 5 })];
    const out = computeCompareDiff(issues, 24, 48, 60);
    expect(out.find((r) => r.issue.id === "PERSIST")?.direction).toBe(
      "unchanged",
    );
  });

  it("excludes issues that fall in neither window", () => {
    // offset 0 peaks 156h ago: outside both 0h±30h and 48h±30h.
    const issues = [mkIssue({ id: "OUTSIDE", peakDayOffset: 0 })];
    const out = computeCompareDiff(issues, 0, 48, 60);
    expect(out.find((r) => r.issue.id === "OUTSIDE")).toBeUndefined();
  });

  it("results carry the issue + a human delta label", () => {
    const issues = [mkIssue({ id: "X", peakDayOffset: 6 })];
    const out = computeCompareDiff(issues, 0, 96, 60);
    const row = out[0];
    expect(row.issue.id).toBe("X");
    expect(typeof row.label).toBe("string");
    expect(row.label.length).toBeGreaterThan(0);
  });

  it("counts rows by direction via countCompareDirections", () => {
    // Playheads 24h / 48h, ±30h: newer band [-6, 54] => offsets 6, 5;
    // older band [18, 78] => offsets 5, 4.
    const issues = [
      mkIssue({ id: "P1", peakDayOffset: 5 }), // unchanged (in both)
      mkIssue({ id: "P2", peakDayOffset: 5 }), // unchanged (in both)
      mkIssue({ id: "OLD", peakDayOffset: 4 }), // resolved (older only)
      mkIssue({ id: "NEW", peakDayOffset: 6 }), // appeared (newer only)
    ];
    const rows = computeCompareDiff(issues, 24, 48, 60);
    expect(countCompareDirections(rows)).toEqual({
      appeared: 1,
      resolved: 1,
      unchanged: 2,
    });
  });

  it("countCompareDirections returns zeros for an empty row list", () => {
    expect(countCompareDirections([])).toEqual({
      appeared: 0,
      resolved: 0,
      unchanged: 0,
    });
  });

  it("sorts results: appeared first, then resolved, then unchanged", () => {
    const issues = [
      mkIssue({ id: "PERSIST", peakDayOffset: 5 }), // unchanged
      mkIssue({ id: "OLD", peakDayOffset: 4 }), // resolved
      mkIssue({ id: "NEW", peakDayOffset: 6 }), // appeared
    ];
    const out = computeCompareDiff(issues, 24, 48, 60);
    const order = out.map((r) => r.direction);
    expect(order.indexOf("appeared")).toBeLessThan(order.indexOf("resolved"));
    expect(order.indexOf("resolved")).toBeLessThan(order.indexOf("unchanged"));
  });

  it("defaults windowHours to the canvas-aligned COMPARE_WINDOW_HOURS", () => {
    const issues = [mkIssue({ id: "X", peakDayOffset: 6 })];
    const viaDefault = computeCompareDiff(issues, 0, 96);
    const viaExplicit = computeCompareDiff(issues, 0, 96, COMPARE_WINDOW_HOURS);
    expect(viaDefault).toEqual(viaExplicit);
  });

  it("agrees with the canvas: the window is centered, not a lookback", () => {
    // Regression guard for the one-sided-window bug. A zone peaking 36h
    // ago (offset 5) renders HOT at a playhead 48h ago (gaussian
    // |36-48| = 12h => ~0.8 intensity) and at the render floor at a
    // playhead 0h ago (|36-0| = 36h => ~0.13). The diff must read it as
    // "resolved" (present then, gone now) — the lookback version called
    // it "appeared", the exact inverse of what the canvas shows.
    const issues = [
      mkIssue({ id: "FADED", peakDayOffset: 5 }), // hot at 48h, floor at 0h
      mkIssue({ id: "FRESH", peakDayOffset: 6 }), // hot at 0h, floor at 48h
    ];
    const out = computeCompareDiff(issues, 0, 48, 60);
    expect(out.find((r) => r.issue.id === "FADED")?.direction).toBe(
      "resolved",
    );
    expect(out.find((r) => r.issue.id === "FRESH")?.direction).toBe(
      "appeared",
    );
  });
});
