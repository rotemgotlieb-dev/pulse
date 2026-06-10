import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ComparePanel } from "@/components/compare/ComparePanel";
import type { CompareDiffRow } from "@/lib/compareDiff";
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
  };
}

const ROWS: CompareDiffRow[] = [
  {
    issue: mkIssue({ id: "NEW-1", title: "Drag targets too narrow" }),
    direction: "appeared",
    label: "new this window",
  },
  {
    issue: mkIssue({ id: "OLD-1", title: "Submit contrast failure" }),
    direction: "resolved",
    label: "no longer firing",
  },
  {
    issue: mkIssue({ id: "SAME-1", title: "Date picker dead zone" }),
    direction: "unchanged",
    label: "still present",
  },
];

describe("ComparePanel", () => {
  it("renders the compare label and active page in the header", () => {
    render(
      <ComparePanel
        rows={ROWS}
        label="Jun 3 vs Jun 9"
        activePage="Task Board"
        onRowClick={() => {}}
      />,
    );
    expect(screen.getByText("What changed")).toBeInTheDocument();
    expect(screen.getByText(/Jun 3 vs Jun 9/)).toBeInTheDocument();
    expect(screen.getByText(/Task Board/)).toBeInTheDocument();
  });

  it("summarizes counts by direction", () => {
    render(
      <ComparePanel
        rows={ROWS}
        label="Jun 3 vs Jun 9"
        activePage="Task Board"
        onRowClick={() => {}}
      />,
    );
    expect(screen.getByText(/1 new/)).toBeInTheDocument();
    expect(screen.getByText(/1 resolved/)).toBeInTheDocument();
    expect(screen.getByText(/1 still present/)).toBeInTheDocument();
  });

  it("renders one row per diff entry with the direction label", () => {
    render(
      <ComparePanel
        rows={ROWS}
        label="Jun 3 vs Jun 9"
        activePage="Task Board"
        onRowClick={() => {}}
      />,
    );
    expect(
      screen.getByRole("button", { name: /Drag targets too narrow.*new this window/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Submit contrast failure.*no longer firing/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Date picker dead zone.*still present/ }),
    ).toBeInTheDocument();
  });

  it("fires onRowClick with the issue id", () => {
    const onRowClick = vi.fn();
    render(
      <ComparePanel
        rows={ROWS}
        label="Jun 3 vs Jun 9"
        activePage="Task Board"
        onRowClick={onRowClick}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Drag targets too narrow/ }),
    );
    expect(onRowClick).toHaveBeenCalledWith("NEW-1");
  });

  it("shows the empty state when there are no diff rows", () => {
    render(
      <ComparePanel
        rows={[]}
        label="Jun 3 vs Jun 9"
        activePage="Task Board"
        onRowClick={() => {}}
      />,
    );
    expect(
      screen.getByText("No changes between these two windows."),
    ).toBeInTheDocument();
  });
});
