import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { HeroScrubber } from "@/components/scrubber/HeroScrubber";

// Interaction tests for the dual-thumb pointer/keyboard state machine —
// the riskiest code in Pass 3. The cases pinned here are the ones the
// adversarial review actually broke:
//   - Esc mid-drag must kill the drag (zombie compare respawn)
//   - pointercancel must never commit a spawn
//   - click vs drag-past-slop on the "+" handle
//   - positional from/to labels when thumbs cross
//   - APG value direction (ArrowRight/Up increase aria-valuenow)

function setup(props: Partial<React.ComponentProps<typeof HeroScrubber>> = {}) {
  const handlers = {
    onChange: vi.fn(),
    onCompareChange: vi.fn(),
    onEnterCompare: vi.fn(),
    onExitCompare: vi.fn(),
    onCancelCompare: vi.fn(),
  };
  const utils = render(
    <HeroScrubber value={0} issues={[]} {...handlers} {...props} />,
  );
  // The track is the presentational parent of the thumbs; give it a
  // real geometry so clientX → hours-ago conversion works in jsdom.
  const track = utils.container.querySelector(
    ".scrubber-thumb",
  )!.parentElement!;
  track.getBoundingClientRect = () =>
    ({
      left: 0,
      right: 736,
      top: 0,
      bottom: 28,
      width: 736,
      height: 28,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }) as DOMRect;
  return { ...utils, ...handlers, track };
}

describe("HeroScrubber — single mode", () => {
  it("reports aria-valuenow in hours-into-track so it increases toward now", () => {
    setup({ value: 0 });
    const thumb = screen.getByRole("slider", { name: "Time scrubber" });
    expect(thumb).toHaveAttribute("aria-valuenow", "168");
  });

  it("ArrowRight and ArrowUp move one day newer; ArrowLeft/Down older", () => {
    const { onChange } = setup({ value: 48 });
    const thumb = screen.getByRole("slider", { name: "Time scrubber" });
    fireEvent.keyDown(thumb, { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith(24);
    fireEvent.keyDown(thumb, { key: "ArrowUp" });
    expect(onChange).toHaveBeenLastCalledWith(24);
    fireEvent.keyDown(thumb, { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith(72);
    fireEvent.keyDown(thumb, { key: "ArrowDown" });
    expect(onChange).toHaveBeenLastCalledWith(72);
  });

  it("PageUp/PageDown jump 3 days, not the whole track", () => {
    const { onChange } = setup({ value: 96 });
    const thumb = screen.getByRole("slider", { name: "Time scrubber" });
    fireEvent.keyDown(thumb, { key: "PageUp" });
    expect(onChange).toHaveBeenLastCalledWith(24);
    fireEvent.keyDown(thumb, { key: "PageDown" });
    expect(onChange).toHaveBeenLastCalledWith(168);
  });

  it("keyboard activation of the + handle spawns at the default offset", () => {
    const { onEnterCompare } = setup();
    fireEvent.click(
      screen.getByRole("button", { name: "Compare two points in time" }),
    );
    expect(onEnterCompare).toHaveBeenCalledTimes(1);
    expect(onEnterCompare).toHaveBeenCalledWith();
  });

  it("pointer click (down + up without movement) spawns once at the default offset", () => {
    const { onEnterCompare, track } = setup();
    const plus = screen.getByRole("button", {
      name: "Compare two points in time",
    });
    fireEvent.pointerDown(plus, { pointerId: 1, clientX: 700 });
    fireEvent.pointerUp(track, { pointerId: 1, clientX: 701 });
    expect(onEnterCompare).toHaveBeenCalledTimes(1);
    expect(onEnterCompare).toHaveBeenCalledWith();
  });

  it("dragging the + past the slop spawns at the cursor position", () => {
    const { onEnterCompare, track } = setup();
    const plus = screen.getByRole("button", {
      name: "Compare two points in time",
    });
    fireEvent.pointerDown(plus, { pointerId: 1, clientX: 700 });
    fireEvent.pointerMove(track, { pointerId: 1, clientX: 400 });
    expect(onEnterCompare).toHaveBeenCalledTimes(1);
    const spawnedAt = onEnterCompare.mock.calls[0][0];
    expect(typeof spawnedAt).toBe("number");
    expect(spawnedAt).toBeGreaterThan(0);
  });

  it("pointercancel on a pending + gesture does NOT spawn compare", () => {
    const { onEnterCompare, track } = setup();
    const plus = screen.getByRole("button", {
      name: "Compare two points in time",
    });
    fireEvent.pointerDown(plus, { pointerId: 1, clientX: 700 });
    fireEvent.pointerCancel(track, { pointerId: 1 });
    expect(onEnterCompare).not.toHaveBeenCalled();
    // And the dead gesture must not spawn on a later stray pointerup.
    fireEvent.pointerUp(track, { pointerId: 1, clientX: 700 });
    expect(onEnterCompare).not.toHaveBeenCalled();
  });
});

describe("HeroScrubber — compare mode", () => {
  it("labels the thumbs positionally: the older thumb is Compare-from", () => {
    setup({ value: 0, compareValue: 48 });
    expect(
      screen.getByRole("slider", { name: "Compare-from time" }),
    ).toHaveAttribute("aria-valuenow", "120"); // 48h ago = 120 into track
    expect(
      screen.getByRole("slider", { name: "Compare-to time" }),
    ).toHaveAttribute("aria-valuenow", "168");
  });

  it("swaps the labels when the thumbs cross", () => {
    setup({ value: 96, compareValue: 24 });
    // Main thumb (96h ago) is now the older endpoint.
    expect(
      screen.getByRole("slider", { name: "Compare-from time" }),
    ).toHaveAttribute("aria-valuenow", "72");
    expect(
      screen.getByRole("slider", { name: "Compare-to time" }),
    ).toHaveAttribute("aria-valuenow", "144");
  });

  it("Esc on a thumb cancels compare AND kills an in-flight drag (zombie regression)", () => {
    const { onCancelCompare, onCompareChange, track } = setup({
      value: 0,
      compareValue: 48,
    });
    const ghost = screen.getByRole("slider", { name: "Compare-from time" });
    fireEvent.pointerDown(ghost, { pointerId: 1, clientX: 526 });
    fireEvent.pointerMove(track, { pointerId: 1, clientX: 500 });
    expect(onCompareChange).toHaveBeenCalled();
    onCompareChange.mockClear();

    fireEvent.keyDown(ghost, { key: "Escape" });
    expect(onCancelCompare).toHaveBeenCalledTimes(1);
    // The pointer is still physically down; its moves must go nowhere.
    fireEvent.pointerMove(track, { pointerId: 1, clientX: 300 });
    expect(onCompareChange).not.toHaveBeenCalled();
  });

  it("hides the + handle and shows Exit compare while comparing", () => {
    const { onExitCompare } = setup({ value: 0, compareValue: 48 });
    expect(
      screen.queryByRole("button", { name: "Compare two points in time" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Exit compare" }));
    expect(onExitCompare).toHaveBeenCalledTimes(1);
  });
});
