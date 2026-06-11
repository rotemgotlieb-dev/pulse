"use client";

/**
 * WhatChangedPanel — F2 (Task 3.7): the weekly delta summary below the
 * canvas. Two columns: regressions (left) and wins (right), top 4 per
 * column ranked by absolute delta magnitude. Answers the Director
 * persona's JTBD ("is the product getting better or worse this week")
 * without opening anything.
 *
 * No "see more" link — the Weekly Brief drawer is the canonical full
 * list (spec lock #3). Rows are links to the issue deep-dive, labeled
 * "Regressed:" / "Improved:" for screen-reader clarity.
 *
 * Scope note: this panel summarizes the WEEK (a fixed editorial window
 * from evidence.recentSpike). The scrubber's compare mode answers the
 * different question "what changed between two moments I chose" — the
 * two surfaces are deliberately named apart (Compare / What changed
 * this week).
 */

import Link from "next/link";
import { useReducedMotion } from "@/lib/useReducedMotion";
import type { Issue } from "@/lib/selectors";

const MAX_ROWS_PER_COLUMN = 4;

type Props = {
  regressions: Issue[];
  wins: Issue[];
};

export function WhatChangedPanel({ regressions, wins }: Props) {
  const reducedMotion = useReducedMotion();

  return (
    <section
      aria-label="What changed this week"
      style={{
        marginTop: 24,
        padding: 16,
        border: "1px dashed var(--warm-gray-100)",
        borderRadius: 10,
        background: "var(--cream)",
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 16,
      }}
    >
      <Column
        title="Regressions this week"
        emptyText="No regressions this week."
        issues={regressions.slice(0, MAX_ROWS_PER_COLUMN)}
        direction="up"
        reducedMotion={reducedMotion}
      />
      <Column
        title="Wins this week"
        emptyText="No wins this week."
        issues={wins.slice(0, MAX_ROWS_PER_COLUMN)}
        direction="down"
        reducedMotion={reducedMotion}
      />
    </section>
  );
}

function Column({
  title,
  emptyText,
  issues,
  direction,
  reducedMotion,
}: {
  title: string;
  emptyText: string;
  issues: Issue[];
  direction: "up" | "down";
  reducedMotion: boolean;
}) {
  const glyph = direction === "up" ? "↑" : "↓";
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <h3
        style={{
          margin: "0 0 6px",
          fontFamily: "var(--font-mono), monospace",
          fontSize: 9,
          fontWeight: 500,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "var(--slate)",
        }}
      >
        <span aria-hidden>{glyph} </span>
        {title}
      </h3>
      {issues.length === 0 && (
        <span
          style={{
            fontSize: 11,
            color: "var(--slate)",
            fontStyle: "italic",
            padding: "4px 2px",
            fontFamily: "var(--font-geist), sans-serif",
          }}
        >
          {emptyText}
        </span>
      )}
      {issues.map((issue, i) => (
        <Row
          key={issue.id}
          issue={issue}
          direction={direction}
          delayMs={reducedMotion ? 0 : i * 40}
          reducedMotion={reducedMotion}
        />
      ))}
    </div>
  );
}

function Row({
  issue,
  direction,
  delayMs,
  reducedMotion,
}: {
  issue: Issue;
  direction: "up" | "down";
  delayMs: number;
  reducedMotion: boolean;
}) {
  const verb = direction === "up" ? "Regressed" : "Improved";
  const arrowColor =
    direction === "up" ? "var(--sev-critical-ink)" : "var(--friction-cool-ink)";
  const spike = issue.evidence?.recentSpike ?? "";
  return (
    <Link
      href={`/issues/${issue.id}`}
      className="what-changed-row"
      aria-label={`${verb} ${spike}: ${issue.component}. ${issue.title}.`}
      style={{
        display: "grid",
        gridTemplateColumns: "14px 1fr auto",
        alignItems: "baseline",
        gap: 8,
        fontFamily: "var(--font-geist), sans-serif",
        fontSize: 12,
        lineHeight: 1.45,
        color: "var(--graphite)",
        textDecoration: "none",
        padding: "5px 4px",
        borderRadius: 6,
        animation: reducedMotion
          ? "none"
          : `paper-rise 360ms var(--ease-base) ${delayMs}ms both`,
        transition: reducedMotion ? "none" : "background 140ms var(--ease-base)",
      }}
    >
      <span
        aria-hidden
        style={{
          fontFamily: "var(--font-mono), monospace",
          fontWeight: 700,
          color: arrowColor,
        }}
      >
        {direction === "up" ? "↑" : "↓"}
      </span>
      <span>
        <strong style={{ color: "var(--ink)", fontWeight: 600 }}>
          {issue.component}:
        </strong>{" "}
        {issue.title}
      </span>
      <span
        aria-hidden
        style={{
          fontFamily: "var(--font-mono), monospace",
          fontSize: 10,
          fontWeight: 600,
          color: arrowColor,
        }}
      >
        {spike}
      </span>
      <style jsx>{`
        :global(.what-changed-row:hover),
        :global(.what-changed-row:focus-visible) {
          background: var(--warm-gray-50);
          outline: none;
        }
        :global(.what-changed-row:focus-visible) {
          outline: 2px solid var(--accent-stroke);
          outline-offset: 1px;
        }
      `}</style>
    </Link>
  );
}
