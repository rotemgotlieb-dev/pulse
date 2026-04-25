"use client";

/**
 * LeaderLine — single thin SVG path connecting the diagnosis card edge to
 * the hot zone center. 1 px stroke in --slate at 40 % opacity, smooth
 * quadratic curve, accent dot at the zone end. Animates in/out via
 * stroke-dashoffset.
 *
 * All coordinates are in container-local CSS pixels (the heatmap host's
 * inset-32 box). Rendered as an absolute, pointer-events: none SVG that
 * fills the container.
 */

import { useEffect, useId, useRef, useState } from "react";

type Props = {
  /** Card edge anchor (the side closest to the zone). */
  from: { x: number; y: number };
  /** Hot zone center. */
  to: { x: number; y: number };
  width: number;
  height: number;
  open: boolean;
};

export function LeaderLine({ from, to, width, height, open }: Props) {
  const pathRef = useRef<SVGPathElement>(null);
  const dotMaskId = useId().replace(/:/g, "");
  const [length, setLength] = useState(0);

  // Smooth quadratic: control point biased upward + halfway between endpoints.
  const cx = (from.x + to.x) / 2;
  const cy = Math.min(from.y, to.y) - 24;
  const d = `M ${from.x} ${from.y} Q ${cx} ${cy} ${to.x} ${to.y}`;

  useEffect(() => {
    if (pathRef.current) {
      setLength(pathRef.current.getTotalLength());
    }
  }, [d]);

  // Drive draw-in / draw-out via stroke-dashoffset.
  const offset = open ? 0 : length;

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
          strokeDashoffset: offset,
          transition: open
            ? "stroke-dashoffset 280ms var(--ease-base)"
            : "stroke-dashoffset 200ms var(--ease-base)",
        }}
      />
      {/* Hot-zone end dot */}
      <circle
        cx={to.x}
        cy={to.y}
        r={4}
        fill="var(--accent)"
        stroke="var(--cream)"
        strokeWidth={1}
        style={{
          opacity: open ? 1 : 0,
          transition: open
            ? "opacity 200ms var(--ease-base) 120ms"
            : "opacity 120ms var(--ease-base)",
        }}
        // dotMaskId reserved for future glow; kept stable across renders
        data-mask-id={dotMaskId}
      />
    </svg>
  );
}
