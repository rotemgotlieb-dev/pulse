import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PageTabs } from "@/components/home/PageTabs";
import type { PageSummary } from "@/lib/selectors";

const summaries: PageSummary[] = [
  { name: "Task Board", maxSeverity: "critical", count: 3 },
  { name: "Onboarding", maxSeverity: "high", count: 3 },
  { name: "Settings", maxSeverity: "medium", count: 2 },
  { name: "Dashboard", maxSeverity: "low", count: 1 },
  { name: "Project View", maxSeverity: null, count: 0 },
];

beforeEach(() => {
  sessionStorage.clear();
});

describe("PageTabs", () => {
  it("renders one tab per summary with the count in the accessible name", () => {
    render(
      <PageTabs summaries={summaries} active="Task Board" onChange={() => {}} />,
    );
    for (const s of summaries) {
      expect(
        screen.getByRole("tab", { name: new RegExp(s.name, "i") }),
      ).toBeInTheDocument();
    }
    // Severity reaches screen readers as text, not color alone (WCAG 1.4.1)
    expect(
      screen.getByRole("tab", { name: /task board.*3 issues.*critical/i }),
    ).toBeInTheDocument();
  });

  it("marks the active tab via aria-selected", () => {
    render(
      <PageTabs summaries={summaries} active="Onboarding" onChange={() => {}} />,
    );
    expect(screen.getByRole("tab", { name: /onboarding/i })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: /settings/i })).toHaveAttribute(
      "aria-selected",
      "false",
    );
  });

  it("calls onChange when a different tab is clicked", () => {
    const onChange = vi.fn();
    render(
      <PageTabs summaries={summaries} active="Task Board" onChange={onChange} />,
    );
    fireEvent.click(screen.getByRole("tab", { name: /settings/i }));
    expect(onChange).toHaveBeenCalledWith("Settings");
  });

  it("supports roving-tabindex arrow navigation per the APG tabs pattern", () => {
    const onChange = vi.fn();
    render(
      <PageTabs summaries={summaries} active="Task Board" onChange={onChange} />,
    );
    const first = screen.getByRole("tab", { name: /task board/i });
    expect(first).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tab", { name: /settings/i })).toHaveAttribute(
      "tabindex",
      "-1",
    );
    fireEvent.keyDown(first, { key: "ArrowRight" });
    expect(onChange).toHaveBeenCalledWith("Onboarding");
  });

  it("carries the tour anchor on the tablist wrapper", () => {
    const { container } = render(
      <PageTabs summaries={summaries} active="Task Board" onChange={() => {}} />,
    );
    expect(container.querySelector("[data-tour='page-tabs']")).toBeTruthy();
  });
});
