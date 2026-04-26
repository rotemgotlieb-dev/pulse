"use client";

/**
 * ProjectViewWireframe — gantt / timeline skeleton.
 *
 * Top: 4 column header bars (sequential timeline labels). Below: 5 horizontal
 * gantt-style bars at varying x-offsets and widths. Each carries a small
 * label bar inside. A few bars use `--accent` at low opacity for variety.
 *
 * The hot zones land on two of the gantt bars (Modal — ISS-009; Breadcrumb —
 * ISS-015 lands near the column headers).
 */

import { WireframeBar } from "./wireframePrimitives";

type GanttRow = {
  /** Start position along the row, 0–1. */
  start: number;
  /** Width along the row, 0–1. */
  width: number;
  /** Optional accent (low-opacity --accent fill) for variety. */
  accent?: boolean;
};

const GANTT_ROWS: GanttRow[] = [
  { start: 0.05, width: 0.32, accent: true },
  { start: 0.20, width: 0.45 },
  { start: 0.40, width: 0.28 },
  { start: 0.55, width: 0.36, accent: true },
  { start: 0.30, width: 0.50 },
];

export function ProjectViewWireframe(_props: { fixedIssues?: string[] } = {}) {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        gap: 18,
      }}
    >
      {/* Column headers */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 16,
          paddingLeft: 8,
          paddingRight: 8,
        }}
      >
        {[0, 1, 2, 3].map((i) => (
          <WireframeBar
            key={i}
            width={i === 0 ? "55%" : i === 1 ? "70%" : i === 2 ? "60%" : "45%"}
            height={8}
            opacity={0.5}
          />
        ))}
      </div>

      {/* Gantt rows */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          gap: 12,
          paddingTop: 8,
          borderTop: "1px solid var(--warm-gray-50)",
        }}
      >
        {GANTT_ROWS.map((row, i) => (
          <div key={i} style={{ position: "relative", height: 38 }}>
            {/* Row baseline */}
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: "50%",
                height: 1,
                background: "var(--warm-gray-50)",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: `${row.start * 100}%`,
                width: `${row.width * 100}%`,
                top: 4,
                bottom: 4,
                background: row.accent
                  ? "rgba(240,120,86,0.18)"
                  : "var(--warm-gray-100)",
                border: row.accent
                  ? "1px solid rgba(240,120,86,0.35)"
                  : "1px solid var(--warm-gray-100)",
                borderRadius: 8,
                display: "flex",
                alignItems: "center",
                paddingLeft: 12,
                paddingRight: 12,
              }}
            >
              <WireframeBar
                width={`${Math.min(70, row.width * 100)}%`}
                height={6}
                opacity={row.accent ? 0.55 : 0.45}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
