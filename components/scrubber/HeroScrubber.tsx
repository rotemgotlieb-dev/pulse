"use client";

/**
 * HeroScrubber — instrument-grade primary control for Pulse.
 *
 * Replaces the previous thin date-picker scrubber. Sits ABOVE the canvas
 * (instrument-grade pattern: primary control at the top of the work
 * area). Contains:
 *
 *   ┌─ eyebrow: TIME RANGE · drag or arrows ──────────────────────┐
 *   ┌─ header: range label  +  DeltaBadge  ────────────────────────┐
 *   ┌─ sparkline: 32 px lane of issue volume ──────────────────────┐
 *   ┌─ track: 24 px row with thumb + ship-event markers ───────────┐
 *   ┌─ footer: "Set range manually" disclosure + "Press ? for keys"┐
 *
 * Accessibility (every critic flagged the previous design here):
 *  - role="slider" on the thumb, aria-valuemin/max/now/text
 *  - aria-valuetext returns a human date string ("June 9, 2026")
 *  - Keyboard: ← / → step 1 day, Page Up / Page Down step 1 week,
 *    Home jumps to now, End jumps to the oldest day in the window.
 *    No Alt/Cmd modifiers (would collide with VoiceOver + system keys).
 *  - prefers-reduced-motion: NO entrance pulse, NO transition tweens.
 *  - Single 600 ms entrance pulse on focus only — never ambient.
 *  - Sparkline carries a hidden <table> text equivalent (WCAG 1.1.1).
 *  - ScrubberDateInputs is the non-drag alternative (WCAG 2.5.7).
 *
 * Time model: `value` is hours-ago. 0 = now, 168 = 7 days ago. Matches
 * the existing Scrubber + AI fly logic so app/page.tsx wiring is a
 * drop-in swap.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import {
  computeWindowHealthDelta,
  formatRangeLabel,
  getShipEvents,
  getSparklinePoints,
  hoursAgoToDate,
} from "@/lib/scrubberMetrics";
import type { Issue } from "@/lib/selectors";
import { DeltaBadge } from "./DeltaBadge";
import { SparklineTrack } from "./SparklineTrack";
import { ScrubberDateInputs } from "./ScrubberDateInputs";

const TOTAL_HOURS = 168; // 7-day window length
const TRACK_PADDING = 8; // px inset on each side of the visible track
const HOURS_PER_DAY = 24;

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
};

function formatValueText(hoursAgo: number): string {
  const d = hoursAgoToDate(hoursAgo);
  return d.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function HeroScrubber({
  value,
  onChange,
  onDragStart,
  onDragEnd,
  issues,
  onShowKeys,
}: Props) {
  const reducedMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [pulse, setPulse] = useState(false);
  const [trackWidth, setTrackWidth] = useState(720);

  const shipEvents = getShipEvents();
  const sparklinePoints = getSparklinePoints(issues, TOTAL_HOURS, value);
  const delta = computeWindowHealthDelta(issues, value, TOTAL_HOURS);
  const rangeLabel = formatRangeLabel(TOTAL_HOURS, value);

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

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const el = trackRef.current;
      if (!el) return;
      el.setPointerCapture(e.pointerId);
      draggingRef.current = true;
      setDragging(true);
      onDragStart?.();
      onChange(valueFromClientX(e.clientX));
    },
    [valueFromClientX, onChange, onDragStart],
  );
  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return;
      onChange(valueFromClientX(e.clientX));
    },
    [valueFromClientX, onChange],
  );
  const onPointerEnd = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      setDragging(false);
      const el = trackRef.current;
      if (el && el.hasPointerCapture(e.pointerId)) {
        el.releasePointerCapture(e.pointerId);
      }
      onDragEnd?.();
    },
    [onDragEnd],
  );

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      let next = value;
      switch (e.key) {
        case "ArrowLeft":
          next = Math.min(TOTAL_HOURS, value + HOURS_PER_DAY);
          break;
        case "ArrowRight":
          next = Math.max(0, value - HOURS_PER_DAY);
          break;
        case "PageUp":
          next = Math.max(0, value - TOTAL_HOURS);
          break;
        case "PageDown":
          next = Math.min(TOTAL_HOURS, value + TOTAL_HOURS);
          break;
        case "Home":
          next = 0;
          break;
        case "End":
          next = TOTAL_HOURS;
          break;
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
      onChange(next);
    },
    [value, onChange, onShowKeys],
  );

  // Single 600ms entrance pulse on focus. Never ambient.
  const onFocus = useCallback(() => {
    if (reducedMotion) return;
    setPulse(true);
    window.setTimeout(() => setPulse(false), 600);
  }, [reducedMotion]);

  // Thumb position
  const usableW = trackWidth - TRACK_PADDING * 2;
  const thumbX = TRACK_PADDING + (1 - value / TOTAL_HOURS) * usableW;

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
        Time range · drag or use arrows · ? for keys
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
        <DeltaBadge delta={delta} />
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

      {/* Track row */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-valuemin={0}
        aria-valuemax={TOTAL_HOURS}
        aria-valuenow={Math.round(value)}
        aria-valuetext={formatValueText(value)}
        aria-label="Time scrubber"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onKeyDown={onKeyDown}
        onFocus={onFocus}
        style={{
          position: "relative",
          width: "100%",
          height: 28,
          cursor: dragging ? "grabbing" : "grab",
          touchAction: "none",
          outline: "none",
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
        {/* Ship-event markers — 8px diamonds. Map x by hoursAgo. */}
        {shipEvents.map((evt) => {
          const x = TRACK_PADDING + (1 - evt.hoursAgo / TOTAL_HOURS) * usableW;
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
        {/* Thumb */}
        <div
          ref={thumbRef}
          aria-hidden
          style={{
            position: "absolute",
            top: "50%",
            left: thumbX,
            width: 20,
            height: 20,
            transform: "translate(-50%, -50%)",
            background: "var(--accent)",
            borderRadius: 999,
            boxShadow: pulse
              ? "0 0 0 6px rgba(240, 120, 86, 0.20), 0 1px 3px rgba(40, 30, 20, 0.18)"
              : "0 1px 3px rgba(40, 30, 20, 0.18)",
            transition: reducedMotion
              ? "none"
              : "left 80ms var(--ease-base, ease), box-shadow 280ms var(--ease-base, ease)",
            border: "2px solid var(--cream)",
          }}
        />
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
    </section>
  );
}
