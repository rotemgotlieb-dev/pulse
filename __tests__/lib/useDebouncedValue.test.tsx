import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

describe("useDebouncedValue", () => {
  it("returns the initial value immediately", () => {
    const { result } = renderHook(() => useDebouncedValue("a", 100));
    expect(result.current).toBe("a");
  });

  it("waits the delay before updating", async () => {
    vi.useFakeTimers();
    try {
      const { result, rerender } = renderHook(
        ({ v }) => useDebouncedValue(v, 100),
        { initialProps: { v: "a" } },
      );
      rerender({ v: "b" });
      expect(result.current).toBe("a");
      await act(async () => {
        vi.advanceTimersByTime(100);
      });
      expect(result.current).toBe("b");
    } finally {
      vi.useRealTimers();
    }
  });
});
