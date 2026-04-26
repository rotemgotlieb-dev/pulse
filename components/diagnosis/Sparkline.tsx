"use client";

/**
 * Sparkline — pure-SVG 7-day mini chart for the diagnosis card.
 *
 * Inputs are normalized 0-1 (hand-authored in issues.json so each curve
 * matches its zone's peakDayOffset). Stroke uses a Catmull-Rom-to-Bezier
 * smoothing so 7 points read as a curve, not a polyline. The fill mirrors
 * the stroke and closes to baseline.
 *
 * Entrance animation: stroke-dasharray draw-in over 400 ms (one rAF after
 * mount so the CSS transition has a discrete before/after — same pattern
 * as the leader line). The fill cross-fades in over 200 ms after the
 * stroke completes. prefers-reduced-motion → render statically.
 */

import { useEffect, useRef, useState } from "react";

type Props = {
  data: number[];           // length 7, values 0..1
  width: number;
  height: number;
  reducedMotion?: boolean;
};

const PAD_Y = 2;

/** Catmull-Rom → cubic-bezier path. Handles 7 points with virtual endpoints. */
function smoothPath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

export function Sparkline({ data, width, height, reducedMotion = false }: Props) {
  const pathRef = useRef<SVGPathElement>(null);
  const [pathLen, setPathLen] = useState(0);
  const [drawn, setDrawn] = useState(false);

  // Map 0-1 data into pixel space (y inverted; padding so the line never
  // kisses the edges).
  const usableH = Math.max(1, height - PAD_Y * 2);
  const stepX = data.length > 1 ? width / (data.length - 1) : 0;
  const points = data.map((v, i) => ({
    x: i * stepX,
    y: PAD_Y + (1 - v) * usableH,
  }));

  const linePath = smoothPath(points);
  const fillPath =
    `${linePath} L ${(points[points.length - 1].x).toFixed(2)} ${height} ` +
    `L ${(points[0].x).toFixed(2)} ${height} Z`;

  // Defer dashoffset draw until one rAF after measurement — same trick the
  // leader line uses: gives the CSS transition a clean before/after delta.
  useEffect(() => {
    if (!pathRef.current) return;
    const len = pathRef.current.getTotalLength();
    setPathLen(len);
    if (reducedMotion) {
      setDrawn(true);
      return;
    }
    const id = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(id);
  }, [linePath, reducedMotion]);

  const lastPoint = points[points.length - 1];

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ display: "block", overflow: "visible" }}
      aria-hidden
    >
      {/* Fill — fades in after stroke completes. */}
      <path
        d={fillPath}
        fill="var(--accent)"
        opacity={drawn ? 0.08 : 0}
        style={{
          transition: reducedMotion
            ? "none"
            : "opacity 200ms var(--ease-base) 280ms",
        }}
      />
      {/* Stroke — draws left→right via stroke-dashoffset. */}
      <path
        ref={pathRef}
        d={linePath}
        fill="none"
        stroke="var(--accent)"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={pathLen || undefined}
        strokeDashoffset={drawn ? 0 : pathLen}
        style={{
          transition: reducedMotion
            ? "none"
            : "stroke-dashoffset 400ms var(--ease-base)",
        }}
      />
      {/* Last-point dot. Fades in toward the end of the stroke draw. */}
      <circle
        cx={lastPoint.x}
        cy={lastPoint.y}
        r={3}
        fill="var(--accent)"
        opacity={drawn ? 1 : 0}
        style={{
          transition: reducedMotion
            ? "none"
            : "opacity 160ms var(--ease-base) 320ms",
        }}
      />
    </svg>
  );
}
