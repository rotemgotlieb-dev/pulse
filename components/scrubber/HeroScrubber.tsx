"use client";

/**
 * HeroScrubber — instrument-grade primary control for Pulse.
 *
 * Replaces the previous thin date-picker scrubber. Sits ABOVE the canvas
 * (instrument-grade pattern: primary control at the top of the work
 * area). Contains:
 *
 *   ┌─ eyebrow: TIME RANGE · drag or arrows ──────────────────────┐
 *   ┌─ header: range label  +  DeltaBadge / Exit compare ──────────┐
 *   ┌─ sparkline: 32 px lane of issue volume ──────────────────────┐
 *   ┌─ track: 24 px row with thumb(s) + ship-event markers ────────┐
 *   ┌─ footer: "Set range manually" disclosure + "Press ? for keys"┐
 *
 * Pass 3 adds compare-as-scoped-interaction: a "+" handle rides the main
 * thumb at rest (dashed ring — always visible per the upgrade's "no
 * hidden affordances" goal). Clicking it spawns a second playhead at a
 * 48 h offset; dragging it pulls the new playhead to the cursor. Both
 * thumbs are then independent sibling role="slider" elements per the
 * WAI-ARIA APG multi-thumb pattern, with a tinted band marking the
 * compared span. Esc cancels (restores the pre-compare position); the
 * "Exit compare" header button commits.
 *
 * Accessibility:
 *  - Each thumb: role="slider", aria-valuemin/max/now, aria-valuetext
 *    with a UTC date string matching the visible labels. In compare
 *    mode the labels are POSITIONAL — whichever thumb is older is
 *    "Compare-from time" — so crossing thumbs never lies to AT users.
 *  - aria-valuenow reports hours-INTO-the-track (0 = oldest, 168 = now)
 *    so ArrowRight/ArrowUp increase the value per the APG convention,
 *    while the internal model stays hours-ago.
 *  - Keyboard per thumb: ←/↓ 1 day older, →/↑ 1 day newer, Page Up /
 *    Page Down 3-day jumps, Home = now, End = oldest (per the Pass 1
 *    plan spec; Home-as-now is the instrument's "go home" gesture).
 *    Esc cancels compare AND ends any in-flight drag. No Alt/Cmd
 *    modifiers (VoiceOver + system key collisions).
 *  - Focus management: spawn moves focus to the new playhead; exit
 *    (either path) returns focus to the main thumb so it never drops
 *    to <body> when the compare thumb / Exit button unmount.
 *  - Strokes that identify controls (ghost-thumb ring, "+" ring, focus
 *    outlines) use --accent-stroke, which meets 3:1 non-text contrast
 *    on both themes (the raw accent is 2.7:1 on cream).
 *  - prefers-reduced-motion: NO entrance pulse, NO transition tweens,
 *    NO spawn pop (gated in globals.css + inline).
 *  - Sparkline carries a hidden <table> text equivalent (WCAG 1.1.1).
 *  - ScrubberDateInputs is the non-drag alternative (WCAG 2.5.7).
 *  - Thumb hit targets are 28 px (WCAG 2.5.8 minimum is 24).
 *
 * Time model: `value` / `compareValue` are hours-ago. 0 = now, 168 = 7
 * days ago. Matches the existing Scrubber + AI fly logic so app/page.tsx
 * wiring is a drop-in swap.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import {
  compareEndpoints,
  computeIntensityDelta,
  formatCompareLabel,
  formatRangeLabel,
  formatSliderDate,
  getShipEvents,
  getSparklinePoints,
  TRACK_HOURS,
} from "@/lib/scrubberMetrics";
import type { Issue } from "@/lib/selectors";
import { DeltaBadge } from "./DeltaBadge";
import { SparklineTrack } from "./SparklineTrack";
import { ScrubberDateInputs } from "./ScrubberDateInputs";

const TOTAL_HOURS = TRACK_HOURS; // 7-day track
const TRACK_PADDING = 8; // px inset on each side of the visible track
const HOURS_PER_DAY = 24;
const PAGE_STEP_HOURS = 72; // PageUp/PageDown: a mid-size 3-day jump
const THUMB_VISUAL = 20; // px diameter of the painted circle
const THUMB_HIT = 28; // px hit target (WCAG 2.5.8 wants >= 24)
const PLUS_VISUAL = 16; // px diameter of the "+" spawn handle
const PLUS_OFFSET = 24; // px from thumb center to handle center
const MOUSE_SLOP_PX = 4; // movement below this counts as a click...
const TOUCH_SLOP_PX = 10; // ...with extra forgiveness for finger jitter

type DragTarget = "main" | "compare";

/** "Δ 3 days back" — transient eyebrow readout while scrubbing (spec
 *  lock #2's Δ-days). Day 0 reads as "now". */
function formatDaysBack(hoursAgo: number): string {
  const days = Math.round(hoursAgo / HOURS_PER_DAY);
  if (days === 0) return "Δ now";
  return `Δ ${days} day${days === 1 ? "" : "s"} back`;
}

type Props = {
  /** Current scrubber position, hours-ago. */
  value: number;
  onChange: (hoursAgo: number) => void;
  onDragStart?: () => void;
  onDragEnd?: () => void;
  /** All issues — used for sparkline + delta. The active page filtering
   *  is the caller's responsibility (Pass 1 stays page-scoped per the
   *  existing Scrubber's contract). */
  issues: Issue[];
  /** Label that appears in the visible "Press ? for keys" affordance, so
   *  the wiring layer can hook it up to the existing KeyboardHelpOverlay. */
  onShowKeys?: () => void;
  /** Pass 3 — compare playhead position (hours-ago). Null/undefined =
   *  compare mode off. State machine lives in lib/useCompareState. */
  compareValue?: number | null;
  onCompareChange?: (hoursAgo: number) => void;
  /** "+" handle activation. No argument = spawn at the default offset;
   *  with argument = spawn at that hours-ago position (drag gesture). */
  onEnterCompare?: (atHoursAgo?: number) => void;
  /** "Exit compare" header button — commits the current main position. */
  onExitCompare?: () => void;
  /** Esc — cancels compare and restores the pre-compare main position. */
  onCancelCompare?: () => void;
};

export function HeroScrubber({
  value,
  onChange,
  onDragStart,
  onDragEnd,
  issues,
  onShowKeys,
  compareValue = null,
  onCompareChange,
  onEnterCompare,
  onExitCompare,
  onCancelCompare,
}: Props) {
  const reducedMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const mainThumbRef = useRef<HTMLDivElement>(null);
  const compareThumbRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const dragTargetRef = useRef<DragTarget>("main");
  const activePointerIdRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  // Pending "+" gesture: pointer went down on the handle but compare has
  // not spawned yet. First move past the slop spawns at the cursor;
  // pointerup without movement spawns at the default offset.
  const pendingPlusRef = useRef<{
    pointerId: number;
    startX: number;
    slop: number;
  } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [mainThumbFocused, setMainThumbFocused] = useState(false);
  const [pulse, setPulse] = useState(false);
  const [trackWidth, setTrackWidth] = useState(720);

  const comparing = compareValue !== null && compareValue !== undefined;
  const endpoints = comparing
    ? compareEndpoints(value, compareValue as number)
    : null;

  const shipEvents = getShipEvents();
  const sparklinePoints = getSparklinePoints(issues, TOTAL_HOURS);
  const delta = computeIntensityDelta(issues, value, TOTAL_HOURS);
  const rangeLabel = endpoints
    ? formatCompareLabel(endpoints.olderHoursAgo, endpoints.newerHoursAgo)
    : formatRangeLabel(TOTAL_HOURS, value);

  // Positional ARIA labels: whichever thumb is currently older reads as
  // "Compare-from time" so crossing the thumbs never inverts the
  // announced direction relative to the header label.
  const compareIsOlder =
    comparing && (compareValue as number) >= value;
  const compareThumbLabel = compareIsOlder
    ? "Compare-from time"
    : "Compare-to time";
  const mainThumbLabel = !comparing
    ? "Time scrubber"
    : compareIsOlder
      ? "Compare-to time"
      : "Compare-from time";

  // Observe the track width so the sparkline + ship markers scale with
  // viewport changes (the parent grid resizes via the side-grid media
  // query at 1400 px).
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const update = () => setTrackWidth(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Focus management across compare transitions: spawn focuses the new
  // playhead (arrow keys steer it immediately); exit focuses the main
  // thumb, because the previously-focused compare thumb or Exit button
  // unmounts and focus would otherwise drop to <body>.
  const wasComparingRef = useRef(comparing);
  useEffect(() => {
    if (comparing && !wasComparingRef.current) {
      compareThumbRef.current?.focus();
    } else if (!comparing && wasComparingRef.current) {
      mainThumbRef.current?.focus();
    }
    wasComparingRef.current = comparing;
  }, [comparing]);

  // Clear the focus-pulse timer on unmount so it can't setState late.
  useEffect(
    () => () => {
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    },
    [],
  );

  // Trailing-debounced (400 ms) polite announcement of the delta badge,
  // so a scrub reads out once after it settles, never per drag frame.
  const deltaText =
    delta.direction === "flat"
      ? "Friction intensity level with the week average."
      : `Friction intensity ${delta.direction === "up" ? "up" : "down"} ${Math.abs(delta.percent)} percent versus the week average.`;
  const [deltaAnnouncement, setDeltaAnnouncement] = useState("");
  const deltaFirstRunRef = useRef(true);
  useEffect(() => {
    // Never announce the mount value (an unprompted page-load readout),
    // and stay quiet during compare mode (its own announcer owns the
    // channel and the badge is unmounted anyway).
    if (deltaFirstRunRef.current) {
      deltaFirstRunRef.current = false;
      return;
    }
    if (comparing) return;
    const t = window.setTimeout(() => setDeltaAnnouncement(deltaText), 400);
    return () => window.clearTimeout(t);
  }, [deltaText, comparing]);

  // Convert clientX → hours-ago. 0 hoursAgo is the rightmost edge.
  const valueFromClientX = useCallback(
    (clientX: number): number => {
      const el = trackRef.current;
      if (!el) return value;
      const rect = el.getBoundingClientRect();
      const usableW = rect.width - TRACK_PADDING * 2;
      const px = Math.min(
        Math.max(clientX - rect.left - TRACK_PADDING, 0),
        usableW,
      );
      const ratio = 1 - px / usableW; // 0 = now (right), 1 = 168h (left)
      return ratio * TOTAL_HOURS;
    },
    [value],
  );

  const routeDrag = useCallback(
    (clientX: number) => {
      const next = valueFromClientX(clientX);
      if (dragTargetRef.current === "compare") {
        onCompareChange?.(next);
      } else {
        onChange(next);
      }
    },
    [valueFromClientX, onChange, onCompareChange],
  );

  /** Begin dragging a thumb. Pointer capture always goes to the track
   *  element — the "+" handle unmounts when compare spawns, and capture
   *  on an unmounting element silently kills the drag. */
  const beginDrag = useCallback(
    (target: DragTarget, pointerId: number) => {
      const el = trackRef.current;
      if (!el) return;
      el.setPointerCapture(pointerId);
      activePointerIdRef.current = pointerId;
      dragTargetRef.current = target;
      draggingRef.current = true;
      setDragging(true);
      onDragStart?.();
    },
    [onDragStart],
  );

  /** Tear down any in-flight drag or pending "+" gesture. Used by
   *  pointerup, pointercancel, and Esc (which must kill the drag too —
   *  otherwise the still-captured pointer keeps emitting moves that
   *  resurrect the cancelled compare mode). */
  const endDrag = useCallback(() => {
    const el = trackRef.current;
    const pid = activePointerIdRef.current;
    if (el && pid !== null && el.hasPointerCapture(pid)) {
      el.releasePointerCapture(pid);
    }
    activePointerIdRef.current = null;
    pendingPlusRef.current = null;
    if (draggingRef.current) {
      draggingRef.current = false;
      setDragging(false);
      onDragEnd?.();
    }
  }, [onDragEnd]);

  const onTrackPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      // Clicking the bare track jumps + drags the NEAREST thumb.
      let target: DragTarget = "main";
      if (comparing) {
        const next = valueFromClientX(e.clientX);
        target =
          Math.abs(next - (compareValue as number)) < Math.abs(next - value)
            ? "compare"
            : "main";
      }
      beginDrag(target, e.pointerId);
      routeDrag(e.clientX);
    },
    [comparing, compareValue, value, valueFromClientX, beginDrag, routeDrag],
  );

  const onThumbPointerDown = useCallback(
    (target: DragTarget) => (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      e.stopPropagation();
      beginDrag(target, e.pointerId);
      e.currentTarget.focus();
    },
    [beginDrag],
  );

  const onPlusPointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      e.stopPropagation();
      const el = trackRef.current;
      if (!el) return;
      el.setPointerCapture(e.pointerId);
      activePointerIdRef.current = e.pointerId;
      pendingPlusRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        slop: e.pointerType === "touch" ? TOUCH_SLOP_PX : MOUSE_SLOP_PX,
      };
    },
    [],
  );

  const onTrackPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const pending = pendingPlusRef.current;
      if (pending && pending.pointerId === e.pointerId) {
        if (Math.abs(e.clientX - pending.startX) < pending.slop) return;
        // Crossed the slop: this is a drag-spawn. Enter at the cursor and
        // keep dragging the new playhead.
        pendingPlusRef.current = null;
        onEnterCompare?.(valueFromClientX(e.clientX));
        dragTargetRef.current = "compare";
        draggingRef.current = true;
        setDragging(true);
        onDragStart?.();
        return;
      }
      if (!draggingRef.current) return;
      routeDrag(e.clientX);
    },
    [routeDrag, onEnterCompare, valueFromClientX, onDragStart],
  );

  const onTrackPointerEnd = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const pending = pendingPlusRef.current;
      const wasPending = pending && pending.pointerId === e.pointerId;
      endDrag();
      // pointercancel = the gesture was aborted (scroll takeover, system
      // gesture). An aborted gesture must never commit an action.
      if (e.type === "pointercancel") return;
      if (wasPending) {
        // Click without drag: spawn at the default 48 h offset.
        onEnterCompare?.();
      }
    },
    [endDrag, onEnterCompare],
  );

  const makeThumbKeyDown = useCallback(
    (target: DragTarget) => (e: React.KeyboardEvent<HTMLDivElement>) => {
      const current =
        target === "compare" && comparing ? (compareValue as number) : value;
      const apply = (next: number) => {
        if (target === "compare") onCompareChange?.(next);
        else onChange(next);
      };
      let next = current;
      switch (e.key) {
        // hours-ago model: "older" = larger value = visually left.
        // Right/Up move toward now (reported aria-valuenow increases).
        case "ArrowLeft":
        case "ArrowDown":
          next = Math.min(TOTAL_HOURS, current + HOURS_PER_DAY);
          break;
        case "ArrowRight":
        case "ArrowUp":
          next = Math.max(0, current - HOURS_PER_DAY);
          break;
        case "PageUp":
          next = Math.max(0, current - PAGE_STEP_HOURS);
          break;
        case "PageDown":
          next = Math.min(TOTAL_HOURS, current + PAGE_STEP_HOURS);
          break;
        case "Home":
          next = 0;
          break;
        case "End":
          next = TOTAL_HOURS;
          break;
        case "Escape":
          if (comparing) {
            // Cancel here, not in the global cascade — focus is ON the
            // instrument, so the intent is unambiguous. stopPropagation
            // keeps the global Esc handler from also closing a card.
            // endDrag() kills any in-flight pointer drag; without it the
            // captured pointer keeps emitting moves after the cancel.
            e.preventDefault();
            e.stopPropagation();
            endDrag();
            onCancelCompare?.();
          }
          return;
        case "?":
          if (onShowKeys) {
            e.preventDefault();
            onShowKeys();
          }
          return;
        default:
          return;
      }
      e.preventDefault();
      apply(next);
    },
    [
      value,
      compareValue,
      comparing,
      onChange,
      onCompareChange,
      onCancelCompare,
      onShowKeys,
      endDrag,
    ],
  );

  // Single 600ms entrance pulse on focus. Never ambient. Focus also
  // surfaces the delta-days eyebrow readout (keyboard parity with drag).
  const onMainThumbFocus = useCallback(() => {
    setMainThumbFocused(true);
    if (reducedMotion) return;
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    setPulse(true);
    pulseTimerRef.current = window.setTimeout(() => setPulse(false), 600);
  }, [reducedMotion]);
  const onMainThumbBlur = useCallback(() => setMainThumbFocused(false), []);

  /** APG slider convention: the reported value must increase when the
   *  user presses Right/Up. Internally we count hours-AGO (0 = now), so
   *  report hours-INTO-the-track instead: 0 = oldest edge, 168 = now. */
  const reportedValue = (hoursAgo: number) =>
    Math.round(TOTAL_HOURS - hoursAgo);

  // Geometry
  const usableW = trackWidth - TRACK_PADDING * 2;
  const xForHours = (h: number) => TRACK_PADDING + (1 - h / TOTAL_HOURS) * usableW;
  const thumbX = xForHours(value);
  const compareX = comparing ? xForHours(compareValue as number) : null;
  // Flip the "+" handle to the left edge when the thumb is near "now"
  // (right edge) so it never overflows the track container.
  const plusX =
    thumbX + PLUS_OFFSET + PLUS_VISUAL / 2 > trackWidth
      ? thumbX - PLUS_OFFSET
      : thumbX + PLUS_OFFSET;

  const thumbBaseStyle: React.CSSProperties = {
    position: "absolute",
    top: "50%",
    width: THUMB_HIT,
    height: THUMB_HIT,
    transform: "translate(-50%, -50%)",
    display: "grid",
    placeItems: "center",
    cursor: dragging ? "grabbing" : "grab",
    touchAction: "none",
  };

  return (
    <section
      aria-label="Time range scrubber"
      style={{
        background: "var(--cream)",
        border: "1px solid var(--warm-gray-100)",
        borderRadius: "var(--radius-md, 14px)",
        padding: "14px 16px 12px",
        fontFamily: "var(--font-geist), sans-serif",
      }}
    >
      {/* Eyebrow */}
      <div
        style={{
          fontFamily: "var(--font-mono), monospace",
          fontSize: 10,
          letterSpacing: "0.10em",
          textTransform: "uppercase",
          color: "var(--slate)",
          marginBottom: 6,
        }}
      >
        {comparing
          ? "Compare · drag either playhead · esc to cancel"
          : dragging || mainThumbFocused
            ? `Time range · ${formatDaysBack(value)}`
            : "Time range · drag or use arrows · ? for keys"}
      </div>

      {/* Header strip */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 8,
        }}
      >
        <h2
          style={{
            margin: 0,
            fontSize: 15,
            fontWeight: 600,
            letterSpacing: "-0.01em",
            color: "var(--ink)",
          }}
        >
          {rangeLabel}
        </h2>
        {comparing ? (
          <button
            type="button"
            onClick={onExitCompare}
            className="exit-compare"
            style={{
              border: "1px solid var(--warm-gray-100)",
              background: "var(--paper)",
              color: "var(--graphite)",
              borderRadius: 999,
              fontFamily: "var(--font-mono), monospace",
              fontSize: 11,
              letterSpacing: "0.04em",
              padding: "6px 12px",
              cursor: "pointer",
              transition: reducedMotion
                ? "none"
                : "color 140ms var(--ease-base), border-color 140ms var(--ease-base)",
            }}
          >
            Exit compare
            <style jsx>{`
              :global(.exit-compare:hover) {
                color: var(--ink) !important;
                border-color: var(--slate) !important;
              }
              :global(.exit-compare:focus-visible) {
                outline: 2px solid var(--accent-stroke);
                outline-offset: 2px;
              }
            `}</style>
          </button>
        ) : (
          <DeltaBadge delta={delta} />
        )}
      </div>

      {/* Sparkline lane — full content width. Width gets refreshed by
          ResizeObserver after the track measures itself; SVG redraws
          cheaply on each pass. */}
      <div style={{ marginBottom: 4 }}>
        <SparklineTrack
          points={sparklinePoints}
          endHoursAgo={value}
          width={trackWidth}
          height={32}
        />
      </div>

      {/* Track row — presentational container; the thumbs carry the
          slider semantics (WAI-ARIA APG multi-thumb pattern). */}
      <div
        ref={trackRef}
        onPointerDown={onTrackPointerDown}
        onPointerMove={onTrackPointerMove}
        onPointerUp={onTrackPointerEnd}
        onPointerCancel={onTrackPointerEnd}
        style={{
          position: "relative",
          width: "100%",
          height: 28,
          cursor: dragging ? "grabbing" : "pointer",
          touchAction: "none",
        }}
      >
        {/* Track line */}
        <div
          aria-hidden
          style={{
            position: "absolute",
            top: "50%",
            left: TRACK_PADDING,
            right: TRACK_PADDING,
            height: 6,
            transform: "translateY(-50%)",
            background: "var(--warm-gray-100)",
            borderRadius: 3,
          }}
        />
        {/* Compared-span band between the two playheads */}
        {comparing && compareX !== null && (
          <div
            aria-hidden
            className="compare-band-enter"
            style={{
              position: "absolute",
              top: "50%",
              left: Math.min(thumbX, compareX),
              width: Math.abs(thumbX - compareX),
              height: 6,
              transform: "translateY(-50%)",
              background:
                "color-mix(in oklab, var(--accent) 18%, transparent)",
              borderRadius: 3,
            }}
          />
        )}
        {/* Ship-event markers — 8px diamonds. Map x by hoursAgo. */}
        {shipEvents.map((evt) => {
          const x = xForHours(evt.hoursAgo);
          return (
            <div
              key={evt.hoursAgo}
              aria-hidden
              title={`Ship event: ${evt.label}`}
              style={{
                position: "absolute",
                top: "50%",
                left: x,
                width: 8,
                height: 8,
                transform: "translate(-50%, -50%) rotate(45deg)",
                background: "var(--graphite)",
                borderRadius: 1,
                opacity: 0.7,
              }}
            />
          );
        })}

        {/* Compare playhead — ghost circle (cream fill, stroke ring). */}
        {comparing && compareX !== null && (
          <div
            ref={compareThumbRef}
            role="slider"
            tabIndex={0}
            aria-valuemin={0}
            aria-valuemax={TOTAL_HOURS}
            aria-valuenow={reportedValue(compareValue as number)}
            aria-valuetext={formatSliderDate(compareValue as number)}
            aria-label={compareThumbLabel}
            className="scrubber-thumb compare-thumb-enter"
            onPointerDown={onThumbPointerDown("compare")}
            onKeyDown={makeThumbKeyDown("compare")}
            style={{ ...thumbBaseStyle, left: compareX }}
          >
            <div
              aria-hidden
              style={{
                width: THUMB_VISUAL,
                height: THUMB_VISUAL,
                borderRadius: 999,
                background: "var(--cream)",
                border: "2px solid var(--accent-stroke)",
                boxShadow: "0 1px 3px rgba(40, 30, 20, 0.18)",
              }}
            />
          </div>
        )}

        {/* Main playhead */}
        <div
          ref={mainThumbRef}
          role="slider"
          tabIndex={0}
          aria-valuemin={0}
          aria-valuemax={TOTAL_HOURS}
          aria-valuenow={reportedValue(value)}
          aria-valuetext={formatSliderDate(value)}
          aria-label={mainThumbLabel}
          className="scrubber-thumb"
          onPointerDown={onThumbPointerDown("main")}
          onKeyDown={makeThumbKeyDown("main")}
          onFocus={onMainThumbFocus}
          onBlur={onMainThumbBlur}
          style={{
            ...thumbBaseStyle,
            left: thumbX,
            transition: reducedMotion
              ? "none"
              : "left 80ms var(--ease-base, ease)",
          }}
        >
          <div
            aria-hidden
            style={{
              width: THUMB_VISUAL,
              height: THUMB_VISUAL,
              borderRadius: 999,
              background: "var(--accent)",
              border: "2px solid var(--cream)",
              boxShadow: pulse
                ? "0 0 0 6px rgba(240, 120, 86, 0.20), 0 1px 3px rgba(40, 30, 20, 0.18)"
                : "0 1px 3px rgba(40, 30, 20, 0.18)",
              transition: reducedMotion
                ? "none"
                : "box-shadow 280ms var(--ease-base, ease)",
            }}
          />
        </div>

        {/* "+" spawn handle — rides the main thumb. Always visible at
            rest (dashed ring per the Pass 5 affordance audit: dashed
            signals "interactive, not yet engaged"; solid on hover).
            Hidden while compare mode is on. */}
        {!comparing && onEnterCompare && (
          <button
            type="button"
            data-tour="compare-handle"
            aria-label="Compare two points in time"
            title="Compare two points in time"
            className="compare-plus"
            onPointerDown={onPlusPointerDown}
            onClick={() => onEnterCompare()}
            style={{
              position: "absolute",
              top: "50%",
              left: plusX,
              width: 24,
              height: 24,
              transform: "translate(-50%, -50%)",
              display: "grid",
              placeItems: "center",
              padding: 0,
              background: "transparent",
              border: 0,
              cursor: "grab",
              touchAction: "none",
              transition: reducedMotion
                ? "none"
                : "left 80ms var(--ease-base, ease)",
            }}
          >
            <span
              aria-hidden
              className="compare-plus-ring"
              style={{
                width: PLUS_VISUAL,
                height: PLUS_VISUAL,
                borderRadius: 999,
                border: "1.5px dashed var(--accent-stroke)",
                background: "var(--cream)",
                display: "grid",
                placeItems: "center",
                color: "var(--accent-stroke)",
                fontSize: 11,
                lineHeight: 1,
                fontFamily: "var(--font-mono), monospace",
                transition: reducedMotion
                  ? "none"
                  : "border-style 140ms, transform 140ms var(--ease-base)",
              }}
            >
              +
            </span>
            <style jsx>{`
              :global(.compare-plus:hover .compare-plus-ring) {
                border-style: solid;
                transform: scale(1.12);
              }
              :global(.compare-plus:focus-visible) {
                outline: 2px solid var(--accent-stroke);
                outline-offset: 2px;
                border-radius: 999px;
              }
            `}</style>
          </button>
        )}
      </div>

      {/* Footer — disclosure + key hint */}
      <div
        style={{
          marginTop: 10,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <ScrubberDateInputs
          endHoursAgo={value}
          onEndChange={onChange}
          windowHours={TOTAL_HOURS}
        />
        <button
          type="button"
          onClick={onShowKeys}
          style={{
            background: "transparent",
            border: 0,
            color: "var(--slate)",
            fontFamily: "var(--font-mono), monospace",
            fontSize: 11,
            letterSpacing: "0.04em",
            cursor: onShowKeys ? "pointer" : "default",
            padding: "4px 8px",
          }}
        >
          Press ? for keys
        </button>
      </div>

      {/* Debounced polite readout of the delta badge (the badge itself
          is aria-hidden). */}
      <div aria-live="polite" className="sr-only">
        {deltaAnnouncement}
      </div>
    </section>
  );
}
