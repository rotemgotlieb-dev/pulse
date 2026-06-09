import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useReducedMotion } from "@/lib/useReducedMotion";

beforeEach(() => {
  vi.unstubAllGlobals();
});

function mockMatchMedia(matches: boolean) {
  // jsdom does not implement matchMedia; stub it directly on window.
  vi.stubGlobal(
    "matchMedia",
    vi.fn((q: string) => ({
      matches,
      media: q,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

describe("useReducedMotion", () => {
  it("returns false when prefers-reduced-motion is no-preference", () => {
    mockMatchMedia(false);
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
  });

  it("returns true when prefers-reduced-motion is reduce", () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(true);
  });
});
