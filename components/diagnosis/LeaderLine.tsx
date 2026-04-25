"use client";

/**
 * LeaderLine — single thin SVG quadratic from the diagnosis card edge to
 * the hot-zone center, with an accent dot at the zone end.
 *
 * Geometry: control point sits at the midpoint of (from, to) offset
 * perpendicularly by ~20 % of the connecting distance, biased upward in
 * screen space. Gives the curve a gentle arc rather than a straight line.
 *
 * Sequencing (per the Phase 4 leader-line spec):
 *   in:  draw-in 280 ms with a 240 ms delay so the card lands first.
 *   out: draw-out 200 ms with no delay; the card delays its own fade by
 *        200 ms so the line retracts before the card disappears.
 *
 * Implementation note on the draw animation: `getTotalLength()` only
 * reports a real number after the path has rendered. So we measure with
 * a useLayoutEffect, then defer the `drawn` flip by one rAF — that gives
 * the dasharray a real value on one frame and the dashoffset a delta to
 * transition on the next.
 */

import { useEffect, useLayoutEffect, useRef, useState } from "react";

type Props = {
  from: { x: number; y: number };
  to: { x: number; y: number };
  width: number;
  height: number;
  open: boolean;
};

const DRAW_IN_DELAY_MS = 240;
const DRAW_IN_MS = 280;
const DRAW_OUT_MS = 200;

export function LeaderLine({ from, to, width, height, open }: Props) {
  const pathRef = useRef<SVGPathElement>(null);
  const [length, setLength] = useState(0);
  const [drawn, setDrawn] = useState(false);

  // Perpendicular control point — biased upward in screen-space y.
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy) || 1;
  const perpScale = dist * 0.2;
  // Rotate (dx, dy) 90° for a perpendicular vector.
  let perpX = -dy / dist;
  let perpY = dx / dist;
  // Flip so we always bow upward (negative y in screen space).
  if (perpY > 0) {
    perpX = -perpX;
    perpY = -perpY;
  }
  const cpx = (from.x + to.x) / 2 + perpX * perpScale;
  const cpy = (from.y + to.y) / 2 + perpY * perpScale;
  const d = `M ${from.x} ${from.y} Q ${cpx} ${cpy} ${to.x} ${to.y}`;

  useLayoutEffect(() => {
    const el = pathRef.current;
    if (!el) return;
    const len = el.getTotalLength();
    if (len !== length) setLength(len);
  }, [d, length]);

  // Defer the drawn flag by one rAF after `open` flips so the
  // dashoffset gets a real CSS transition (not an instantaneous swap).
  useEffect(() => {
    if (length === 0) return;
    const id = requestAnimationFrame(() => setDrawn(open));
    return () => cancelAnimationFrame(id);
  }, [open, length]);

  const dashOffset = drawn ? 0 : length;
  // Dot fades in toward the end of the path's draw, fades out fast on close.
  const DOT_IN_DELAY = DRAW_IN_DELAY_MS + DRAW_IN_MS - 100;

  return (
    <svg
      aria-hidden
      width={width}
      height={height}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width,
        height,
        pointerEvents: "none",
        overflow: "visible",
      }}
    >
      <path
        ref={pathRef}
        d={d}
        fill="none"
        stroke="var(--slate)"
        strokeOpacity={0.4}
        strokeWidth={1}
        strokeLinecap="round"
        style={{
          strokeDasharray: length || 1,
          strokeDashoffset: dashOffset,
          transition: open
            ? `stroke-dashoffset ${DRAW_IN_MS}ms var(--ease-base) ${DRAW_IN_DELAY_MS}ms`
            : `stroke-dashoffset ${DRAW_OUT_MS}ms var(--ease-base)`,
        }}
      />
      <circle
        cx={to.x}
        cy={to.y}
        r={4}
        fill="var(--accent)"
        stroke="var(--cream)"
        strokeWidth={1}
        style={{
          opacity: drawn ? 1 : 0,
          transition: open
            ? `opacity 200ms var(--ease-base) ${DOT_IN_DELAY}ms`
            : `opacity 120ms var(--ease-base)`,
        }}
      />
    </svg>
  );
}
