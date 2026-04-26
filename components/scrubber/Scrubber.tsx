"use client";

/**
 * Scrubber — 7-day timeline. Direct manipulation: handle follows cursor x
 * within strip bounds; releases snap to the nearest hour (24 * 7 = 168
 * positions). Pointer events (not mouse-only) so it works on touch + pen.
 *
 * Time model: `value` is **hours ago**. 0 = now (rightmost), 168 = 7 days
 * ago (leftmost). Day labels are derived from `new Date()` at render time.
 *
 * Phase 10 polish: a header caption ("SHOWING DATA THROUGH · Sat, Apr 25"
 * with a "drag to explore the week" hint right-aligned) sits 32 px above
 * the strip; the day-tick under the handle gains visual emphasis (2 px
 * stroke, --ink label, vertical hairline up to the handle); the floating
 * caption pill above the handle is now permanently visible at 60 %
 * opacity, jumping to 100 % during drag.
 *
 * Accessibility: handle is role=slider, focusable, ArrowLeft/Right move
 * 1 hour, Shift+Arrow moves 1 day, Home/End jump to ends.
 */

import { useCallback, useRef, useState } from "react";

const TOTAL_HOURS = 168; // 7 days * 24 h
const TRACK_PADDING = 28; // px inset on each side of the strip
const TRACK_Y = 30; // y of the horizontal track line (handle sits here)

const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const WEEKDAYS_LONG = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function formatDayTick(daysFromNow: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - daysFromNow);
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()}`;
}

function formatCaption(hoursAgo: number): string {
  const ms = Date.now() - hoursAgo * 3_600_000;
  const d = new Date(ms);
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()}`;
}

/** Header caption — "Sat, Apr 25" style. Long-form weekday + month name +
 *  date, no time. Used in the row above the strip; calls out the date that
 *  the heatmap is currently anchored to. */
function formatHeaderDate(hoursAgo: number): string {
  const ms = Date.now() - hoursAgo * 3_600_000;
  const d = new Date(ms);
  const wd = WEEKDAYS_LONG[d.getDay()];
  const month = MONTHS[d.getMonth()];
  return `${wd}, ${month} ${d.getDate()}`;
}

type Props = {
  /** Hours ago — 0 = now, 168 = 7 days ago. */
  value: number;
  onChange: (hoursAgo: number) => void;
  onDragStart?: () => void;
  onDragEnd?: () => void;
};

export function Scrubber({ value, onChange, onDragStart, onDragEnd }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [focused, setFocused] = useState(false);

  // 0 hoursAgo → ratio 1 (right). 168 hoursAgo → ratio 0 (left).
  const xRatio = 1 - value / TOTAL_HOURS;

  // Active day-tick — closest of the 7 ticks (0 = today, 6 = 6 days ago).
  // i goes left → right, so: i=0 → 6 days ago, i=6 → today.
  const activeTickIndex = Math.round(6 * xRatio);

  const valueFromClientX = useCallback((clientX: number): number => {
    const track = trackRef.current;
    if (!track) return value;
    const r = track.getBoundingClientRect();
    const usable = r.width - 2 * TRACK_PADDING;
    if (usable <= 0) return value;
    const localX = clientX - r.left - TRACK_PADDING;
    const ratio = Math.min(1, Math.max(0, localX / usable));
    return (1 - ratio) * TOTAL_HOURS;
  }, [value]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    draggingRef.current = true;
    setDragging(true);
    onDragStart?.();
    onChange(valueFromClientX(e.clientX));
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    onChange(valueFromClientX(e.clientX));
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setDragging(false);
    const snapped = Math.round(valueFromClientX(e.clientX));
    onChange(Math.min(TOTAL_HOURS, Math.max(0, snapped)));
    onDragEnd?.();
    try {
      (e.currentTarget as Element).releasePointerCapture?.(e.pointerId);
    } catch {
      /* no-op */
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    let delta = 0;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") delta = 1; // earlier
    else if (e.key === "ArrowRight" || e.key === "ArrowUp") delta = -1; // later
    else if (e.key === "Home") {
      e.preventDefault();
      onChange(TOTAL_HOURS);
      return;
    } else if (e.key === "End") {
      e.preventDefault();
      onChange(0);
      return;
    } else return;
    if (e.shiftKey) delta *= 24;
    e.preventDefault();
    const next = Math.min(TOTAL_HOURS, Math.max(0, Math.round(value + delta)));
    onChange(next);
  };

  // Shared positioning expression for handle + caption.
  const xCalc = `calc(${TRACK_PADDING}px + (100% - ${TRACK_PADDING * 2}px) * ${xRatio})`;

  return (
    <div className="mt-4">
      {/* Header row — "SHOWING DATA THROUGH · Sat, Apr 25"  +  hint */}
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: 16,
          marginBottom: 8,
          paddingLeft: 4,
          paddingRight: 4,
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <span
            style={{
              fontFamily: "var(--font-mono), monospace",
              fontSize: 11,
              letterSpacing: "0.10em",
              textTransform: "uppercase",
              color: "var(--slate)",
            }}
          >
            Showing data through
          </span>
          <span
            style={{
              fontFamily: "var(--font-geist), sans-serif",
              fontSize: 14,
              fontWeight: 500,
              color: "var(--ink)",
              letterSpacing: "-0.005em",
            }}
          >
            {formatHeaderDate(value)}
          </span>
        </div>
        <span
          style={{
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 12,
            fontStyle: "italic",
            color: "var(--slate)",
          }}
        >
          drag to explore the week
        </span>
      </div>

      {/* Strip */}
      <div
        style={{
          position: "relative",
          height: 72,
          background: "var(--warm-gray-50)",
          border: "1px solid var(--warm-gray-100)",
          borderRadius: "var(--radius-lg)",
          userSelect: "none",
          touchAction: "none",
        }}
      >
      <div
        ref={trackRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{
          position: "absolute",
          inset: 0,
          cursor: dragging ? "grabbing" : "pointer",
        }}
      >
        {/* Horizontal track line */}
        <div
          aria-hidden
          style={{
            position: "absolute",
            top: TRACK_Y,
            left: TRACK_PADDING,
            right: TRACK_PADDING,
            height: 1,
            background: "var(--warm-gray-100)",
          }}
        />

        {/* 7 day tick marks + labels. The active tick (closest to the
            handle) gets bolder paint + an --ink label, plus a hairline
            climbing up from its top to the handle's vertical centerline. */}
        {Array.from({ length: 7 }, (_, i) => {
          const ratio = i / 6;
          const left = `calc(${TRACK_PADDING}px + (100% - ${TRACK_PADDING * 2}px) * ${ratio})`;
          const daysAgo = 6 - i; // i=0 → 6 days ago (left), i=6 → today (right)
          const isActive = i === activeTickIndex;
          return (
            <div
              key={i}
              aria-hidden
              style={{
                position: "absolute",
                top: 0,
                left,
                transform: "translateX(-50%)",
                pointerEvents: "none",
              }}
            >
              {/* Hairline climbing from the tick toward the handle. Only
                  drawn for the active tick. Reaches up to TRACK_Y - 14
                  (bottom of the handle), reading as a quiet alignment guide. */}
              {isActive && (
                <div
                  style={{
                    position: "absolute",
                    top: TRACK_Y - 14,
                    height: 10,
                    left: "50%",
                    transform: "translateX(-50%)",
                    width: 1,
                    background: "var(--warm-gray-100)",
                  }}
                />
              )}
              {/* Tick mark */}
              <div
                style={{
                  position: "absolute",
                  top: TRACK_Y - 4,
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: isActive ? 2 : 1,
                  height: 9,
                  background: isActive ? "var(--ink)" : "var(--warm-gray-100)",
                  borderRadius: isActive ? 1 : 0,
                }}
              />
              {/* Label */}
              <div
                style={{
                  position: "absolute",
                  top: TRACK_Y + 16,
                  left: "50%",
                  transform: "translateX(-50%)",
                  fontFamily: "var(--font-mono), monospace",
                  fontSize: 10,
                  letterSpacing: "0.08em",
                  color: isActive ? "var(--ink)" : "var(--slate)",
                  fontWeight: isActive ? 500 : 400,
                  whiteSpace: "nowrap",
                }}
              >
                {formatDayTick(daysAgo)}
              </div>
            </div>
          );
        })}

        {/* Always-visible floating caption pill — 60 % opacity at rest,
            100 % during drag. Provides a permanent "what's selected"
            indicator above the handle.
            Phase 12: pill content is "DAY DD" only (no time-of-day). When
            the handle enters the last 15 % of the track (xRatio ≥ 0.85),
            the pill's anchor shifts from centered (-50 %) to right-aligned
            (-100 %) so it never extends past the strip's right edge. The
            CSS transition smooths the swap as the user drags toward the
            edge. */}
        <div
          aria-hidden
          style={{
            position: "absolute",
            top: TRACK_Y - 22,
            left: xCalc,
            transform: `translate(${xRatio >= 0.85 ? "-100%" : "-50%"}, -100%)`,
            padding: "5px 9px",
            background: "var(--paper)",
            border: "1px solid var(--warm-gray-100)",
            borderRadius: "var(--radius-sm)",
            boxShadow: dragging ? "var(--shadow-float)" : "var(--shadow-card)",
            fontFamily: "var(--font-mono), monospace",
            fontSize: 11,
            letterSpacing: "0.04em",
            color: "var(--ink)",
            whiteSpace: "nowrap",
            pointerEvents: "none",
            opacity: dragging ? 1 : 0.6,
            transition:
              "opacity var(--dur-micro) var(--ease-base), box-shadow var(--dur-micro) var(--ease-base), transform 200ms var(--ease-base)",
          }}
        >
          {formatCaption(value)}
        </div>

        {/* Handle */}
        <div
          role="slider"
          tabIndex={0}
          aria-label="Timeline scrubber — last 7 days"
          aria-valuemin={0}
          aria-valuemax={TOTAL_HOURS}
          aria-valuenow={Math.round(value)}
          aria-valuetext={formatCaption(value)}
          aria-orientation="horizontal"
          onKeyDown={onKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            position: "absolute",
            top: TRACK_Y,
            left: xCalc,
            transform: "translate(-50%, -50%)",
            width: 28,
            height: 28,
            borderRadius: 999,
            background: "var(--cream)",
            border: "1px solid var(--warm-gray-100)",
            boxShadow:
              focused
                ? "0 0 0 3px rgba(240,120,86,0.35), var(--shadow-card)"
                : "var(--shadow-card)",
            cursor: dragging ? "grabbing" : "grab",
            outline: "none",
            transitionProperty: "box-shadow",
            transitionDuration: "var(--dur-micro)",
            transitionTimingFunction: "var(--ease-base)",
          }}
        />
      </div>
      </div>
    </div>
  );
}
