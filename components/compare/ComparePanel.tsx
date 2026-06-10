"use client";

/**
 * ComparePanel — the unified diff list for Pass 3 compare mode.
 *
 * Replaces the FrictionPanel in the side column while two playheads are
 * on the scrubber. Per the adversarial cognitive-load critique, the diff
 * is a single ranked list rather than a canvas split: the canvas stays
 * whole (the primary diagnostic surface is never bisected) and this list
 * is the text-equivalent answer to "what changed between these two
 * moments" (WCAG 1.1.1 for the compared heatmap states).
 *
 * Rows are grouped by the diff classifier's sort: appeared (new friction,
 * worst news first), then resolved (wins), then unchanged. Direction is
 * triple-encoded — glyph, color, AND label — so it survives color
 * blindness and high-contrast themes (WCAG 1.4.1), mirroring the
 * SeverityShape convention from Pass 4.
 *
 * Clicking a row opens that issue's diagnosis card on the canvas via the
 * existing zone-open mechanic (leader line + card). The scrubber thumbs
 * are deliberately NOT moved on row click: repositioning a playhead
 * would mutate the very comparison the user is reading.
 *
 * Placement: .compare-stack, NOT .side-panel — the FrictionPanel hides
 * itself below 1400px, but during compare this panel is the feature's
 * only readout, so it stacks under the canvas instead (the same way the
 * ConnectedIssuesPanel does).
 */

import { useReducedMotion } from "@/lib/useReducedMotion";
import {
  countCompareDirections,
  type CompareDiffRow,
  type CompareDirection,
} from "@/lib/compareDiff";
import { SeverityShape } from "@/components/issues/SeverityShape";

type Props = {
  /** Diff rows, pre-sorted by lib/compareDiff (appeared → resolved → unchanged). */
  rows: CompareDiffRow[];
  /** Header label, e.g. "Jun 3 vs Jun 9". */
  label: string;
  /** Page the diff is scoped to (matches the canvas). */
  activePage: string;
  /** Opens the issue's diagnosis card on the canvas. */
  onRowClick: (issueId: string) => void;
};

const GLYPH_FOR: Record<CompareDirection, string> = {
  appeared: "▲",
  resolved: "▼",
  unchanged: "−",
};

// Friction-palette tokens, not --accent: the glyphs describe friction
// state (hotter / cooler / steady), and the Pass 5 accent audit caps
// --accent to playhead, active thumb, and selected node.
const COLOR_FOR: Record<CompareDirection, string> = {
  appeared: "var(--friction-molten)",
  resolved: "var(--friction-cool)",
  unchanged: "var(--slate)",
};

export function ComparePanel({ rows, label, activePage, onRowClick }: Props) {
  const reducedMotion = useReducedMotion();
  const counts = countCompareDirections(rows);

  return (
    <aside
      className="compare-stack"
      role="region"
      aria-label={`What changed, ${label}`}
    >
      <h2
        style={{
          fontFamily: "var(--font-mono-display)",
          fontWeight: 500,
          fontSize: 16,
          letterSpacing: "-0.01em",
          color: "var(--ink)",
        }}
      >
        What changed
      </h2>
      <p
        className="mt-1"
        style={{
          fontFamily: "var(--font-mono), monospace",
          fontSize: 11,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "var(--slate)",
        }}
      >
        {label} · {activePage}
      </p>

      {/* Direction summary — glyphs are decorative (aria-hidden); the
          words carry the meaning for screen readers. */}
      <p
        className="mt-3"
        style={{
          fontFamily: "var(--font-mono), monospace",
          fontSize: 11,
          letterSpacing: "0.02em",
          color: "var(--graphite)",
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <span>
          <span aria-hidden style={{ color: COLOR_FOR.appeared }}>
            {GLYPH_FOR.appeared}{" "}
          </span>
          {counts.appeared} new
        </span>
        <span>
          <span aria-hidden style={{ color: COLOR_FOR.resolved }}>
            {GLYPH_FOR.resolved}{" "}
          </span>
          {counts.resolved} resolved
        </span>
        <span>
          <span aria-hidden style={{ color: COLOR_FOR.unchanged }}>
            {GLYPH_FOR.unchanged}{" "}
          </span>
          {counts.unchanged} still present
        </span>
      </p>

      {rows.length === 0 ? (
        <p
          className="mt-5"
          style={{
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 13,
            color: "var(--slate)",
            fontStyle: "italic",
          }}
        >
          No changes between these two windows.
        </p>
      ) : (
        <ul
          role="list"
          className="mt-4"
          style={{
            margin: 0,
            padding: 0,
            listStyle: "none",
            display: "flex",
            flexDirection: "column",
            gap: 2,
          }}
        >
          {rows.map((row) => (
            <DiffRow
              key={row.issue.id}
              row={row}
              reducedMotion={reducedMotion}
              onClick={() => onRowClick(row.issue.id)}
            />
          ))}
        </ul>
      )}
    </aside>
  );
}

function DiffRow({
  row,
  reducedMotion,
  onClick,
}: {
  row: CompareDiffRow;
  reducedMotion: boolean;
  onClick: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-label={`${row.issue.title}. ${row.issue.severity} severity. ${row.label}. ${row.issue.component}.`}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          width: "100%",
          minHeight: 44,
          padding: "6px 8px",
          background: "transparent",
          border: 0,
          borderRadius: 8,
          color: "var(--ink)",
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 13,
          textAlign: "left",
          cursor: "pointer",
          transition: reducedMotion
            ? "none"
            : "background 140ms var(--ease-base, ease), transform 140ms var(--ease-base, ease)",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "var(--paper)";
          if (!reducedMotion) {
            e.currentTarget.style.transform = "translateY(-1px)";
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "transparent";
          e.currentTarget.style.transform = "translateY(0)";
        }}
        onFocus={(e) => {
          e.currentTarget.style.background = "var(--paper)";
        }}
        onBlur={(e) => {
          e.currentTarget.style.background = "transparent";
        }}
      >
        <SeverityShape severity={row.issue.severity} size={12} />
        <span
          style={{
            flex: 1,
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            gap: 2,
          }}
        >
          <span
            style={{
              fontWeight: 500,
              borderBottom: "1px dotted var(--warm-gray-100)",
              paddingBottom: 1,
              lineHeight: 1.3,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {row.issue.title}
          </span>
          {/* Direction color lives on the decorative glyph only; the
              label text stays in graphite so the 10px type meets 4.5:1
              on both themes (the teal fails at 1.8:1 on cream). */}
          <span
            style={{
              fontFamily: "var(--font-mono), monospace",
              fontSize: 10,
              letterSpacing: "0.04em",
              lineHeight: 1.2,
              color: "var(--graphite)",
            }}
          >
            <span aria-hidden style={{ color: COLOR_FOR[row.direction] }}>
              {GLYPH_FOR[row.direction]}{" "}
            </span>
            {row.label}
            <span style={{ color: "var(--slate)" }}>
              {" · "}
              {row.issue.component}
            </span>
          </span>
        </span>
      </button>
    </li>
  );
}
