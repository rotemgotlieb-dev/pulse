"use client";

/**
 * SparklineTrack — 32px SVG lane that visualizes issue volume per day
 * over the scrubber's window. Sits between the header strip and the
 * track itself.
 *
 * Accessibility: a visually-hidden <table> mirrors the same data,
 * referenced by aria-describedby on the SVG. WCAG 1.1.1 — every
 * visualization needs a text equivalent.
 *
 * No interactivity: pointer events pass through to the underlying
 * track. Visualization only.
 */

import { useId } from "react";
import { hoursAgoToDate } from "@/lib/scrubberMetrics";

type Props = {
  /** Values ordered OLDEST → NEWEST. Max length 14 in practice. */
  points: number[];
  /** Hours-ago for the right edge of the window (0 = now). */
  endHoursAgo: number;
  /** Width of the entire scrubber's content area in pixels. */
  width: number;
  /** Height of the SVG. Default 32 matches HeroScrubber's 32px lane. */
  height?: number;
};

export function SparklineTrack({
  points,
  endHoursAgo,
  width,
  height = 32,
}: Props) {
  const tableId = useId();

  if (points.length === 0) {
    return null;
  }

  const max = Math.max(1, ...points);
  const stepX = points.length === 1 ? width / 2 : width / (points.length - 1);
  const padY = 4;
  const usableH = height - padY * 2;

  const yFor = (v: number) => padY + (usableH - (v / max) * usableH);
  const xFor = (i: number) => i * stepX;

  // Build line + area paths
  const lineD = points
    .map((v, i) => `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(2)} ${yFor(v).toFixed(2)}`)
    .join(" ");

  const areaD =
    `${lineD} L ${xFor(points.length - 1).toFixed(2)} ${height} ` +
    `L ${xFor(0).toFixed(2)} ${height} Z`;

  // Day labels for the hidden table — derived from endHoursAgo + step.
  // points[0] is the OLDEST day in the window. Each subsequent point is
  // one day newer.
  const daysSpan = points.length;
  const now = new Date();
  const dayLabels = points.map((_, i) => {
    const dayOffset = daysSpan - 1 - i + Math.round(endHoursAgo / 24);
    const date = hoursAgoToDate(dayOffset * 24, now);
    return date.toISOString().slice(0, 10);
  });

  return (
    <div style={{ position: "relative", width, height }}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        aria-describedby={tableId}
        role="img"
        aria-label="Issue volume sparkline over the selected window"
        style={{ display: "block", pointerEvents: "none" }}
      >
        <path d={areaD} fill="var(--accent)" fillOpacity={0.18} />
        <path
          d={lineD}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.85}
        />
      </svg>

      {/* Visually-hidden text equivalent. Wrapped in a container so all
          its children inherit the clip rule. */}
      <table
        id={tableId}
        style={{
          position: "absolute",
          width: 1,
          height: 1,
          overflow: "hidden",
          clip: "rect(0 0 0 0)",
          clipPath: "inset(50%)",
          whiteSpace: "nowrap",
        }}
      >
        <caption>Issue volume per day in the selected window</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Issue count</th>
          </tr>
        </thead>
        <tbody>
          {points.map((v, i) => (
            <tr key={dayLabels[i]}>
              <th scope="row">{dayLabels[i]}</th>
              <td>{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
