import { describe, it, expect } from "vitest";
import {
  getPageSummary,
  getPagesSortedBySeverity,
  getWeeklyChanges,
  getWeeklyChangesInterleaved,
  type Issue,
  type IssueStatus,
  type Severity,
} from "@/lib/selectors";

const baseIssue = (overrides: Partial<Issue>): Issue => ({
  id: "ISS-X",
  title: "T",
  severity: "low",
  page: "Task Board",
  component: "C",
  affectedUsers: 100,
  position: { x: 0, y: 0 },
  peakDayOffset: 0,
  evidence: { recentSpike: "+5%", affectedSessions: "1", topSegment: "all" },
  ...overrides,
});

describe("getPageSummary", () => {
  it("returns max severity + count for a page", () => {
    const issues = [
      baseIssue({ id: "A", page: "Task Board", severity: "medium" }),
      baseIssue({ id: "B", page: "Task Board", severity: "critical" }),
      baseIssue({ id: "C", page: "Onboarding", severity: "low" }),
    ];
    const summary = getPageSummary("Task Board", issues);
    expect(summary.maxSeverity).toBe("critical");
    expect(summary.count).toBe(2);
  });

  it("returns null severity + count 0 for a page with no issues", () => {
    const summary = getPageSummary("Project View", []);
    expect(summary.maxSeverity).toBeNull();
    expect(summary.count).toBe(0);
  });
});

describe("getPagesSortedBySeverity", () => {
  it("sorts pages severity-descending, then count-descending, then alphabetical", () => {
    const issues = [
      baseIssue({ id: "A", page: "Task Board", severity: "critical" }),
      baseIssue({ id: "B", page: "Task Board", severity: "critical" }),
      baseIssue({ id: "C", page: "Onboarding", severity: "critical" }),
      baseIssue({ id: "D", page: "Settings", severity: "high" }),
      baseIssue({ id: "E", page: "Dashboard", severity: "low" }),
    ];
    const sorted = getPagesSortedBySeverity(issues);
    expect(sorted.map((p) => p.name)).toEqual([
      "Task Board",
      "Onboarding",
      "Settings",
      "Dashboard",
      "Project View",
    ]);
  });

  it("falls back to declared PAGES order when no issues", () => {
    const sorted = getPagesSortedBySeverity([]);
    expect(sorted.map((p) => p.name)).toEqual([
      "Task Board",
      "Onboarding",
      "Settings",
      "Dashboard",
      "Project View",
    ]);
  });
});

describe("getWeeklyChanges", () => {
  it("splits into regressions/wins, filtered to |delta| >= 5", () => {
    const issues = [
      baseIssue({
        id: "A",
        evidence: { recentSpike: "+23%", affectedSessions: "1", topSegment: "x" },
      }),
      baseIssue({
        id: "B",
        evidence: { recentSpike: "-14%", affectedSessions: "1", topSegment: "x" },
      }),
      baseIssue({
        id: "C",
        evidence: { recentSpike: "+3%", affectedSessions: "1", topSegment: "x" },
      }), // below threshold
      baseIssue({
        id: "D",
        evidence: { recentSpike: "Steady", affectedSessions: "1", topSegment: "x" },
      }), // filtered
      baseIssue({
        id: "E",
        evidence: { recentSpike: "broken", affectedSessions: "1", topSegment: "x" },
      }), // null
    ];
    const { regressions, wins } = getWeeklyChanges(issues);
    expect(regressions.map((i) => i.id)).toEqual(["A"]);
    expect(wins.map((i) => i.id)).toEqual(["B"]);
  });

  it("sorts each side by absolute delta magnitude descending", () => {
    const issues = [
      baseIssue({
        id: "A",
        evidence: { recentSpike: "+8%", affectedSessions: "1", topSegment: "x" },
      }),
      baseIssue({
        id: "B",
        evidence: { recentSpike: "+30%", affectedSessions: "1", topSegment: "x" },
      }),
      baseIssue({
        id: "C",
        evidence: { recentSpike: "+15%", affectedSessions: "1", topSegment: "x" },
      }),
    ];
    const { regressions } = getWeeklyChanges(issues);
    expect(regressions.map((i) => i.id)).toEqual(["B", "C", "A"]);
  });
});

describe("getWeeklyChangesInterleaved", () => {
  it("returns top N rows interleaved by absolute delta magnitude", () => {
    const issues = [
      baseIssue({
        id: "A",
        evidence: { recentSpike: "+30%", affectedSessions: "1", topSegment: "x" },
      }),
      baseIssue({
        id: "B",
        evidence: { recentSpike: "-25%", affectedSessions: "1", topSegment: "x" },
      }),
      baseIssue({
        id: "C",
        evidence: { recentSpike: "+8%", affectedSessions: "1", topSegment: "x" },
      }),
    ];
    const top2 = getWeeklyChangesInterleaved(issues, 2);
    expect(top2.map((i) => i.id)).toEqual(["A", "B"]);
  });
});

describe("getPageSummary status filtering", () => {
  const mk = (id: string, severity: Severity, status?: IssueStatus): Issue => ({
    id,
    title: id,
    severity,
    status,
    page: "Dashboard",
    component: "X",
    affectedUsers: 10,
    position: { x: 1, y: 1 },
    peakDayOffset: 1,
  });

  it("ignores monitoring/resolved issues for the dot AND the count", () => {
    const issues = [
      mk("A", "high", "monitoring"),
      mk("B", "critical", "resolved"),
      mk("C", "medium", "open"),
    ];
    const summary = getPageSummary("Dashboard", issues);
    expect(summary.maxSeverity).toBe("medium");
    expect(summary.count).toBe(1);
  });
});

