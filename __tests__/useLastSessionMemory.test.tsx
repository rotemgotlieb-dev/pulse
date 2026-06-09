import { render, act } from "@testing-library/react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { useLastSessionMemory } from "@/lib/useLastSessionMemory";

let lastSnapshot: any = null;
let lastUpdate: ((p: any) => void) | null = null;

function Harness() {
  const { snapshot, update } = useLastSessionMemory();
  lastSnapshot = snapshot;
  lastUpdate = update;
  return null;
}

beforeEach(() => {
  localStorage.clear();
  lastSnapshot = null;
  lastUpdate = null;
  vi.useRealTimers();
});

describe("useLastSessionMemory", () => {
  it("reads the existing snapshot on mount", () => {
    localStorage.setItem(
      "pulse_session",
      JSON.stringify({ layer: "rageClicks", selectedIssueId: "ISS-007" }),
    );
    render(<Harness />);
    expect(lastSnapshot).toEqual({
      layer: "rageClicks",
      selectedIssueId: "ISS-007",
    });
  });

  it("returns empty snapshot when localStorage has nothing", () => {
    render(<Harness />);
    expect(lastSnapshot).toEqual({});
  });

  it("returns empty snapshot when localStorage holds garbage JSON", () => {
    localStorage.setItem("pulse_session", "not-valid-json{");
    render(<Harness />);
    expect(lastSnapshot).toEqual({});
  });

  it("merges patches into the in-memory snapshot immediately", () => {
    render(<Harness />);
    act(() => {
      lastUpdate?.({ layer: "deadClicks" });
    });
    expect(lastSnapshot.layer).toBe("deadClicks");
    act(() => {
      lastUpdate?.({ selectedIssueId: "ISS-002" });
    });
    expect(lastSnapshot).toEqual({
      layer: "deadClicks",
      selectedIssueId: "ISS-002",
    });
  });

  it("debounces localStorage writes by 200 ms", () => {
    vi.useFakeTimers();
    render(<Harness />);
    act(() => {
      lastUpdate?.({ layer: "friction" });
    });
    expect(localStorage.getItem("pulse_session")).toBeNull();
    act(() => {
      vi.advanceTimersByTime(199);
    });
    expect(localStorage.getItem("pulse_session")).toBeNull();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(JSON.parse(localStorage.getItem("pulse_session") || "{}")).toEqual({
      layer: "friction",
    });
  });

  it("collapses rapid updates into a single localStorage write", () => {
    vi.useFakeTimers();
    render(<Harness />);
    act(() => {
      lastUpdate?.({ layer: "friction" });
      lastUpdate?.({ layer: "rageClicks" });
      lastUpdate?.({ layer: "deadClicks" });
    });
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(JSON.parse(localStorage.getItem("pulse_session") || "{}")).toEqual({
      layer: "deadClicks",
    });
  });
});
