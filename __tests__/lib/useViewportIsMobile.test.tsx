import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useViewportIsMobile } from "@/lib/useViewportIsMobile";

beforeEach(() => {
  vi.unstubAllGlobals();
});

function mockMatchMedia(matches: boolean) {
  const spy = vi.fn((q: string) => ({
    matches,
    media: q,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
  vi.stubGlobal("matchMedia", spy);
  return spy;
}

describe("useViewportIsMobile", () => {
  it("returns true when matchMedia matches", () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => useViewportIsMobile());
    expect(result.current).toBe(true);
  });

  it("returns false when matchMedia does not match", () => {
    mockMatchMedia(false);
    const { result } = renderHook(() => useViewportIsMobile());
    expect(result.current).toBe(false);
  });

  it("uses 768 as the default breakpoint", () => {
    const spy = mockMatchMedia(false);
    renderHook(() => useViewportIsMobile());
    expect(spy).toHaveBeenCalledWith("(max-width: 768px)");
  });

  it("honors custom breakpoint", () => {
    const spy = mockMatchMedia(false);
    renderHook(() => useViewportIsMobile(640));
    expect(spy).toHaveBeenCalledWith("(max-width: 640px)");
  });
});
