import { describe, it, expect } from "vitest";
import { getRelatedIssues } from "@/lib/relatedIssues";
import type { Issue } from "@/lib/selectors";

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
    fix: partial.fix,
  };
}

describe("getRelatedIssues", () => {
  it("returns an empty list when the target id is not in the dataset", () => {
    const issues = [mkIssue({ id: "ISS-001" })];
    expect(getRelatedIssues("ISS-NOPE", issues)).toEqual([]);
  });

  it("does NOT include the target issue itself", () => {
    const issues = [
      mkIssue({ id: "ISS-001" }),
      mkIssue({ id: "ISS-002" }),
    ];
    const out = getRelatedIssues("ISS-001", issues);
    expect(out.find((r) => r.issue.id === "ISS-001")).toBeUndefined();
  });

  it("caps results at 5 rows", () => {
    const issues = [
      mkIssue({ id: "ISS-001", component: "Button" }),
      ...Array.from({ length: 8 }, (_, i) =>
        mkIssue({ id: `ISS-EXTRA-${i}`, component: "Button" }),
      ),
    ];
    const out = getRelatedIssues("ISS-001", issues);
    expect(out.length).toBeLessThanOrEqual(5);
  });

  it("ranks shared-component issues above same-page-only issues", () => {
    const issues = [
      mkIssue({ id: "TARGET", component: "DatePicker", page: "Onboarding" }),
      mkIssue({ id: "SAME-COMPONENT", component: "DatePicker", page: "Other" }),
      mkIssue({ id: "SAME-PAGE", component: "Button", page: "Onboarding" }),
    ];
    const out = getRelatedIssues("TARGET", issues);
    expect(out[0].issue.id).toBe("SAME-COMPONENT");
    expect(out[1].issue.id).toBe("SAME-PAGE");
  });

  it("labels shared-component relationships with the component name", () => {
    const issues = [
      mkIssue({ id: "TARGET", component: "DatePicker" }),
      mkIssue({ id: "SAME-COMPONENT", component: "DatePicker" }),
    ];
    const out = getRelatedIssues("TARGET", issues);
    expect(out[0].relationship.toLowerCase()).toContain("datepicker");
  });

  it("labels same-page-only relationships with 'same page'", () => {
    const issues = [
      mkIssue({ id: "TARGET", component: "DatePicker", page: "Onboarding" }),
      mkIssue({ id: "SAME-PAGE", component: "Button", page: "Onboarding" }),
    ];
    const out = getRelatedIssues("TARGET", issues);
    expect(out[0].relationship.toLowerCase()).toContain("page");
  });

  it("excludes issues that share NOTHING with the target", () => {
    const issues = [
      mkIssue({
        id: "TARGET",
        component: "DatePicker",
        page: "Onboarding",
        severity: "high",
      }),
      mkIssue({
        id: "UNRELATED",
        component: "Modal",
        page: "Settings",
        severity: "low",
      }),
    ];
    const out = getRelatedIssues("TARGET", issues);
    expect(out.find((r) => r.issue.id === "UNRELATED")).toBeUndefined();
  });

  it("returns results in descending score order", () => {
    const issues = [
      mkIssue({ id: "TARGET", component: "X", page: "P", severity: "high" }),
      // Highest: shares component AND page AND severity
      mkIssue({ id: "ALL3", component: "X", page: "P", severity: "high" }),
      // Mid: shares component only
      mkIssue({ id: "COMP", component: "X", page: "Q", severity: "low" }),
      // Low: shares severity only
      mkIssue({ id: "SEV", component: "Y", page: "Q", severity: "high" }),
    ];
    const out = getRelatedIssues("TARGET", issues);
    expect(out.map((r) => r.issue.id)).toEqual(["ALL3", "COMP", "SEV"]);
  });
});
