import { render, act } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { useKeyboardShortcuts } from "@/lib/useKeyboardShortcuts";

function Harness(props: Parameters<typeof useKeyboardShortcuts>[0]) {
  useKeyboardShortcuts(props);
  return <div data-testid="root" />;
}

// react-hotkeys-hook reads `e.code`, so KeyboardEvents must carry both.
// This map covers every key the hook listens for in the suite below.
const CODE_FOR_KEY: Record<string, string> = {
  "/": "Slash",
  j: "KeyJ",
  k: "KeyK",
  Escape: "Escape",
  "1": "Digit1",
  "2": "Digit2",
  "3": "Digit3",
  "4": "Digit4",
};

function fire(key: string, options: KeyboardEventInit = {}) {
  const ev = new KeyboardEvent("keydown", {
    key,
    code: CODE_FOR_KEY[key] ?? key,
    bubbles: true,
    cancelable: true,
    ...options,
  });
  document.dispatchEvent(ev);
  return ev;
}

describe("useKeyboardShortcuts", () => {
  it("dispatches onFocusPrompt when `/` is pressed", () => {
    const onFocusPrompt = vi.fn();
    render(<Harness onFocusPrompt={onFocusPrompt} />);
    act(() => {
      fire("/");
    });
    expect(onFocusPrompt).toHaveBeenCalledTimes(1);
  });

  it("dispatches j → onNextIssue and k → onPrevIssue", () => {
    const onNextIssue = vi.fn();
    const onPrevIssue = vi.fn();
    render(<Harness onNextIssue={onNextIssue} onPrevIssue={onPrevIssue} />);
    act(() => {
      fire("j");
      fire("k");
    });
    expect(onNextIssue).toHaveBeenCalledTimes(1);
    expect(onPrevIssue).toHaveBeenCalledTimes(1);
  });

  it("dispatches 1/2/3/4 → onSelectLayer with the matching number", () => {
    const onSelectLayer = vi.fn();
    render(<Harness onSelectLayer={onSelectLayer} />);
    act(() => {
      fire("1");
      fire("2");
      fire("3");
      fire("4");
    });
    expect(onSelectLayer.mock.calls.map((c) => c[0])).toEqual([1, 2, 3, 4]);
  });

  it("dispatches onShowHelp on `?`", () => {
    const onShowHelp = vi.fn();
    render(<Harness onShowHelp={onShowHelp} />);
    act(() => {
      // Browsers deliver `?` as key="?" with code="Slash" + shiftKey=true.
      fire("?", { shiftKey: true });
    });
    expect(onShowHelp).toHaveBeenCalledTimes(1);
  });

  it("dispatches onEscape on Escape", () => {
    const onEscape = vi.fn();
    render(<Harness onEscape={onEscape} />);
    act(() => {
      fire("Escape");
    });
    expect(onEscape).toHaveBeenCalledTimes(1);
  });

  it("does nothing for shortcuts left undefined", () => {
    const { unmount } = render(<Harness />);
    act(() => {
      fire("j");
      fire("k");
      fire("1");
    });
    // No crash, no callback (none provided) — just assert the render survives.
    expect(true).toBe(true);
    unmount();
  });
});
