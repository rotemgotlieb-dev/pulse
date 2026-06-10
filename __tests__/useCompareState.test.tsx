import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useCompareState } from "@/lib/useCompareState";

// The hook owns the compare-thumb position + the enter/exit state machine.
// `currentTime` (the main thumb) stays owned by the page; the hook only
// reads it for snapshots and calls `setCurrentTime` on cancel-restore.

function setup(currentTime = 0) {
  const setCurrentTime = vi.fn();
  const utils = renderHook(
    ({ ct }) => useCompareState({ currentTime: ct, setCurrentTime }),
    { initialProps: { ct: currentTime } },
  );
  return { ...utils, setCurrentTime };
}

describe("useCompareState", () => {
  it("starts with compare mode off", () => {
    const { result } = setup();
    expect(result.current.compareTime).toBeNull();
    expect(result.current.isComparing).toBe(false);
  });

  it("enter() spawns the compare thumb 48h older than the main thumb", () => {
    const { result } = setup(24);
    act(() => result.current.enter());
    expect(result.current.compareTime).toBe(72);
    expect(result.current.isComparing).toBe(true);
  });

  it("enter() falls back to the newer side when the older side has no room", () => {
    // Main thumb at 150h: 150 + 48 = 198 > 168, so spawn newer (150 - 48).
    const { result } = setup(150);
    act(() => result.current.enter());
    expect(result.current.compareTime).toBe(102);
  });

  it("enter(at) spawns at an explicit position, clamped to the track", () => {
    const { result } = setup(0);
    act(() => result.current.enter(400));
    expect(result.current.compareTime).toBe(168);
  });

  it("enter() while already comparing is a no-op", () => {
    const { result } = setup(0);
    act(() => result.current.enter());
    const first = result.current.compareTime;
    act(() => result.current.enter(10));
    expect(result.current.compareTime).toBe(first);
  });

  it("move() repositions the compare thumb, clamped to the track", () => {
    const { result } = setup(0);
    act(() => result.current.enter());
    act(() => result.current.move(-12));
    expect(result.current.compareTime).toBe(0);
    act(() => result.current.move(96));
    expect(result.current.compareTime).toBe(96);
  });

  it("exitKeep() drops the compare thumb without touching the main thumb", () => {
    const { result, setCurrentTime } = setup(24);
    act(() => result.current.enter());
    act(() => result.current.exitKeep());
    expect(result.current.compareTime).toBeNull();
    expect(setCurrentTime).not.toHaveBeenCalled();
  });

  it("cancelRestore() restores the main thumb to its position at enter time", () => {
    const { result, rerender, setCurrentTime } = setup(24);
    act(() => result.current.enter());
    // User drags the main thumb mid-compare...
    rerender({ ct: 120 });
    // ...then cancels. Esc must NOT silently commit the new timestamp.
    act(() => result.current.cancelRestore());
    expect(setCurrentTime).toHaveBeenCalledWith(24);
    expect(result.current.compareTime).toBeNull();
  });

  it("cancelRestore() when not comparing is a safe no-op", () => {
    const { result, setCurrentTime } = setup(24);
    act(() => result.current.cancelRestore());
    expect(setCurrentTime).not.toHaveBeenCalled();
    expect(result.current.compareTime).toBeNull();
  });

  it("move() when not comparing is a no-op and cannot resurrect the mode", () => {
    // Regression guard: a pointer drag whose Esc already cancelled the
    // mode keeps emitting moves until pointerup; those must not re-enter
    // compare with the restore snapshot already destroyed.
    const { result } = setup(0);
    act(() => result.current.move(96));
    expect(result.current.compareTime).toBeNull();
    act(() => result.current.enter());
    act(() => result.current.cancelRestore());
    act(() => result.current.move(96));
    expect(result.current.compareTime).toBeNull();
    expect(result.current.isComparing).toBe(false);
  });
});
