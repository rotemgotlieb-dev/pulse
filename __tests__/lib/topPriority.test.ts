import { describe, it, expect } from "vitest";
import { getTopIssue, getTodaysPriority } from "@/lib/topPriority";
import type { Issue } from "@/lib/selectors";

const baseIssue = (overrides: Partial<Issue>): Issue => ({
  id: "ISS-001",
  title: "Test issue",
  severity: "critical",
  page: "Task Board",
  component: "Test",
  affectedUsers: 1000,
  position: { x: 50, y: 50 },
  peakDayOffset: 3,
  evidence: { recentSpike: "+12%", affectedSessions: "1000", topSegment: "all" },
  ...overrides,
});

describe("getTopIssue", () => {
  it("returns the highest-severity issue", () => {
    const issues: Issue[] = [
      baseIssue({ id: "ISS-A", severity: "low" }),
      baseIssue({ id: "ISS-B", severity: "critical" }),
      baseIssue({ id: "ISS-C", severity: "medium" }),
    ];
    expect(getTopIssue(issues)?.id).toBe("ISS-B");
  });

  it("breaks severity ties by larger positive recent spike", () => {
    const issues: Issue[] = [
      baseIssue({
        id: "ISS-A",
        severity: "critical",
        evidence: { recentSpike: "+12%", affectedSessions: "1", topSegment: "x" },
      }),
      baseIssue({
        id: "ISS-B",
        severity: "critical",
        evidence: { recentSpike: "+23%", affectedSessions: "1", topSegment: "x" },
      }),
    ];
    expect(getTopIssue(issues)?.id).toBe("ISS-B");
  });

  it("does not surface issues with a chained projected negative spike", () => {
    const issues: Issue[] = [
      baseIssue({
        id: "ISS-A",
        severity: "critical",
        evidence: { recentSpike: "+50% → -10%", affectedSessions: "1", topSegment: "x" },
      }),
      baseIssue({
        id: "ISS-B",
        severity: "critical",
        evidence: { recentSpike: "+15%", affectedSessions: "1", topSegment: "x" },
      }),
    ];
    expect(getTopIssue(issues)?.id).toBe("ISS-B");
  });

  it("returns null when the issues list is empty", () => {
    expect(getTopIssue([])).toBeNull();
  });
});

describe("getTodaysPriority", () => {
  it("returns the top issue when at least one critical exists", () => {
    const issues: Issue[] = [
      baseIssue({ id: "ISS-A", severity: "critical" }),
      baseIssue({ id: "ISS-B", severity: "low" }),
    ];
    expect(getTodaysPriority(issues)?.id).toBe("ISS-A");
  });

  it("returns the top issue when at least one high exists (no criticals)", () => {
    const issues: Issue[] = [
      baseIssue({ id: "ISS-A", severity: "high" }),
      baseIssue({ id: "ISS-B", severity: "low" }),
    ];
    expect(getTodaysPriority(issues)?.id).toBe("ISS-A");
  });

  it("returns null when no critical or high open issues exist", () => {
    const issues: Issue[] = [
      baseIssue({ id: "ISS-A", severity: "medium" }),
      baseIssue({ id: "ISS-B", severity: "low" }),
    ];
    expect(getTodaysPriority(issues)).toBeNull();
  });

  it("skips non-open issues even when they are critical/high", () => {
    const issues: Issue[] = [
      baseIssue({ id: "ISS-MON", severity: "high", status: "monitoring" }),
      baseIssue({ id: "ISS-RES", severity: "critical", status: "resolved" }),
      baseIssue({ id: "ISS-OPEN", severity: "medium", status: "open" }),
    ];
    // No OPEN critical/high exists -> empty state, never the monitoring one.
    expect(getTodaysPriority(issues)).toBeNull();
  });
});

