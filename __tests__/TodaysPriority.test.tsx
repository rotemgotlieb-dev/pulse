import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { TodaysPriority } from "@/components/home/TodaysPriority";
import type { Issue } from "@/lib/selectors";

const realIssue: Issue = {
  id: "ISS-002",
  title:
    "Drag targets on Task Board columns are too narrow for reliable interaction",
  severity: "critical",
  page: "Task Board",
  component: "KanbanColumn",
  affectedUsers: 9800,
  position: { x: 50, y: 50 },
  peakDayOffset: 3,
  evidence: {
    recentSpike: "+23%",
    affectedSessions: "1247",
    topSegment: "trackpad",
  },
};

beforeEach(() => {
  sessionStorage.clear();
});

describe("TodaysPriority", () => {
  it("renders the empty state when no issue is provided", () => {
    render(<TodaysPriority issue={null} />);
    expect(screen.getByText(/no critical issues open/i)).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("renders the priority message when an issue is provided", async () => {
    render(<TodaysPriority issue={realIssue} />);
    await waitFor(() => {
      expect(screen.getByText(/KanbanColumn/i)).toBeInTheDocument();
    });
  });

  it("sets sessionStorage.pulse_priority_typed after the typewriter completes", async () => {
    render(<TodaysPriority issue={realIssue} />);
    await waitFor(
      () => {
        expect(sessionStorage.getItem("pulse_priority_typed")).toBe("true");
      },
      { timeout: 4000 },
    );
  }, 5000);

  it("skips the typewriter when pulse_priority_typed is already set", () => {
    sessionStorage.setItem("pulse_priority_typed", "true");
    render(<TodaysPriority issue={realIssue} />);
    // Full message present synchronously — no animation frame needed.
    expect(screen.getByText(/9.8k users/i)).toBeInTheDocument();
  });

  it("does NOT set sessionStorage on the empty state", async () => {
    render(<TodaysPriority issue={null} />);
    await new Promise((r) => setTimeout(r, 200));
    expect(sessionStorage.getItem("pulse_priority_typed")).toBeNull();
  });

  it("renders as a link to the issue deep-dive", () => {
    render(<TodaysPriority issue={realIssue} />);
    const link = screen.getByRole("link", { name: /open issue/i });
    expect(link).toHaveAttribute("href", "/issues/ISS-002");
  });
});
