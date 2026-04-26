"use client";

/**
 * TaskBoardWireframe — procedural SVG-ish substrate.
 *
 * Phase 10: pushed from "blueprint abstraction" toward stylized-real. Real
 * column headers (BACKLOG / IN PROGRESS / REVIEW / DONE), real task strings
 * ("Refactor authentication flow", "Update onboarding copy", …), assignee
 * avatar dots with initials, due-date pills, top toolbar with "+ New task"
 * + search input, filter pills row above the columns. Same vocabulary as
 * before (cream surfaces, hairline warm-gray borders, paper bg) — just
 * specific enough that reviewers recognize a real kanban product.
 *
 * Spatial distribution of friction-zones is unchanged: drop zones still
 * sit between columns (ISS-002), the date picker zone still lands on a
 * card area (ISS-003), task-card action area (ISS-007), filter dropdown
 * top-right (ISS-008), priority label (ISS-014). Hot zone positions are
 * authored in `data/issues.json` so they continue to read meaningfully.
 *
 * Phase 5 morph: when "ISS-002" is in `fixedIssues`, column gap morphs
 * `BROKEN_GAP` (8 px) → `FIXED_GAP` (24 px) over 720 ms with the contract
 * ease, and dashed drop-zone overlays fade in inside the now-wider gaps.
 *
 * The wireframe is HTML-first now (with embedded SVG drop-zone overlays for
 * the morph). HTML lets the real text render with proper font metrics
 * across breakpoints; the previous all-SVG approach was clean for the morph
 * but boxed us out of real typography.
 */

import { motion, useReducedMotion, type Transition } from "motion/react";
import { Plus, Search } from "lucide-react";
import type { CSSProperties } from "react";

const BROKEN_GAP = 8;
const FIXED_GAP = 24;

const MORPH_TRANSITION: Transition = {
  duration: 0.72,
  ease: [0.32, 0.72, 0, 1],
};

type TaskCard = {
  title: string;
  due: string;
  assignee: { initial: string; tone: "warm" | "cool" | "ink" | "slate" };
  hasTag?: boolean;
  /** Optional priority tone — colors the left-edge stripe on the card. */
  priority?: "high" | "medium" | "low";
};

type Column = {
  title: string;
  count: number;
  cards: TaskCard[];
};

const ASSIGNEE_BG: Record<TaskCard["assignee"]["tone"], string> = {
  warm: "var(--accent)",
  cool: "var(--friction-cool)",
  ink: "var(--ink)",
  slate: "var(--slate)",
};

const PRIORITY_BG: Record<NonNullable<TaskCard["priority"]>, string> = {
  high: "var(--sev-critical)",
  medium: "var(--warning)",
  low: "var(--friction-cool)",
};

/** 4 columns × 2-3 cards = 9 cards across the board. Hand-authored to
 *  feel like a real product team's board; mix of titles and assignees
 *  tunes the visual rhythm. */
const COLUMNS: Column[] = [
  {
    title: "BACKLOG",
    count: 7,
    cards: [
      {
        title: "Refactor authentication flow",
        due: "Apr 28",
        assignee: { initial: "M", tone: "warm" },
        priority: "high",
      },
      {
        title: "Design system audit Q3",
        due: "May 02",
        assignee: { initial: "J", tone: "cool" },
        hasTag: true,
      },
      {
        title: "Migrate analytics events",
        due: "May 05",
        assignee: { initial: "K", tone: "ink" },
      },
    ],
  },
  {
    title: "IN PROGRESS",
    count: 4,
    cards: [
      {
        title: "Update onboarding copy",
        due: "Tomorrow",
        assignee: { initial: "S", tone: "warm" },
        priority: "medium",
      },
      {
        title: "Fix mobile nav overflow",
        due: "Today",
        assignee: { initial: "A", tone: "cool" },
        priority: "high",
      },
      {
        title: "Wire dashboard widgets",
        due: "Apr 27",
        assignee: { initial: "M", tone: "ink" },
        hasTag: true,
      },
    ],
  },
  {
    title: "REVIEW",
    count: 3,
    cards: [
      {
        title: "Settings panel hierarchy",
        due: "Apr 26",
        assignee: { initial: "J", tone: "warm" },
        priority: "medium",
      },
      {
        title: "Toggle label fix",
        due: "Apr 25",
        assignee: { initial: "K", tone: "slate" },
        hasTag: true,
      },
    ],
  },
  {
    title: "DONE",
    count: 12,
    cards: [
      {
        title: "Schema validation pass",
        due: "Apr 22",
        assignee: { initial: "S", tone: "ink" },
      },
      {
        title: "Light-mode token sweep",
        due: "Apr 21",
        assignee: { initial: "A", tone: "cool" },
        hasTag: true,
      },
    ],
  },
];

const FILTERS = [
  { label: "All", active: true },
  { label: "My tasks", active: false },
  { label: "Mentions", active: false },
  { label: "Recent", active: false },
];

export function TaskBoardWireframe({
  fixedIssues = [],
  style,
}: {
  fixedIssues?: string[];
  style?: CSSProperties;
}) {
  const reducedMotion = useReducedMotion();
  const transition: Transition = reducedMotion ? { duration: 0 } : MORPH_TRANSITION;
  const isFixed = fixedIssues.includes("ISS-002");
  const gap = isFixed ? FIXED_GAP : BROKEN_GAP;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        gap: 12,
        ...style,
      }}
    >
      {/* Top toolbar — "+ New task" + search + count chips */}
      <Toolbar />

      {/* Filter pills */}
      <FilterRow />

      {/* Columns */}
      <motion.div
        animate={{ gap }}
        initial={{ gap }}
        transition={transition}
        style={{
          display: "flex",
          flex: 1,
          minHeight: 0,
          alignItems: "stretch",
        }}
      >
        {COLUMNS.map((col, ci) => (
          <ColumnCard key={ci} column={col} />
        ))}
      </motion.div>

      {/* Drop-zone overlays — paint over the column gap when fix is on. */}
      <DropZoneOverlays isFixed={isFixed} transition={transition} gap={gap} />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function Toolbar() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
      }}
    >
      <button
        type="button"
        aria-hidden
        tabIndex={-1}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          background: "var(--ink)",
          color: "var(--paper)",
          padding: "8px 12px",
          borderRadius: 999,
          border: 0,
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 12,
          fontWeight: 500,
          lineHeight: 1,
          cursor: "default",
          flexShrink: 0,
        }}
      >
        <Plus size={12} strokeWidth={2.4} />
        New task
      </button>

      {/* Search */}
      <div
        style={{
          flex: 1,
          minWidth: 0,
          maxWidth: 280,
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          padding: "7px 12px",
          borderRadius: 999,
          background: "var(--paper)",
          border: "1px solid var(--warm-gray-100)",
        }}
      >
        <Search size={12} strokeWidth={1.6} style={{ color: "var(--slate)" }} />
        <span
          style={{
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 12,
            color: "var(--slate)",
          }}
        >
          Search tasks…
        </span>
      </div>

      <div style={{ flex: 1 }} />

      {/* View / sort affordances on the right */}
      <span
        style={{
          fontFamily: "var(--font-mono), monospace",
          fontSize: 11,
          letterSpacing: "0.06em",
          color: "var(--slate)",
        }}
      >
        SORT · DUE
      </span>
      <span
        style={{
          fontFamily: "var(--font-mono), monospace",
          fontSize: 11,
          letterSpacing: "0.06em",
          color: "var(--slate)",
        }}
      >
        VIEW · KANBAN
      </span>
    </div>
  );
}

function FilterRow() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 6,
      }}
    >
      {FILTERS.map((f) => (
        <span
          key={f.label}
          style={{
            display: "inline-flex",
            alignItems: "center",
            padding: "5px 12px",
            borderRadius: 999,
            background: f.active ? "var(--ink)" : "var(--warm-gray-50)",
            color: f.active ? "var(--paper)" : "var(--graphite)",
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 11,
            fontWeight: 500,
            lineHeight: 1,
          }}
        >
          {f.label}
        </span>
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function ColumnCard({ column }: { column: Column }) {
  return (
    <div
      style={{
        flex: 1,
        minWidth: 0,
        display: "flex",
        flexDirection: "column",
        gap: 8,
        background: "var(--warm-gray-50)",
        border: "1px solid var(--warm-gray-100)",
        borderRadius: 12,
        padding: 10,
        overflow: "hidden",
      }}
    >
      {/* Column header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          paddingLeft: 4,
          paddingRight: 4,
          paddingTop: 4,
        }}
      >
        <span
          style={{
            fontFamily: "var(--font-mono), monospace",
            fontSize: 11,
            letterSpacing: "0.10em",
            color: "var(--slate)",
            textTransform: "uppercase",
          }}
        >
          {column.title}
        </span>
        <span
          aria-hidden
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            minWidth: 22,
            height: 18,
            padding: "0 6px",
            borderRadius: 999,
            background: "var(--paper)",
            border: "1px solid var(--warm-gray-100)",
            fontFamily: "var(--font-mono), monospace",
            fontSize: 10,
            color: "var(--graphite)",
            letterSpacing: "0.04em",
          }}
        >
          {column.count}
        </span>
      </div>

      {/* Cards */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 8,
          minHeight: 0,
        }}
      >
        {column.cards.map((card, i) => (
          <Card key={i} card={card} />
        ))}
      </div>
    </div>
  );
}

function Card({ card }: { card: TaskCard }) {
  return (
    <div
      style={{
        position: "relative",
        background: "var(--cream)",
        border: "1px solid var(--warm-gray-100)",
        borderRadius: 8,
        padding: "10px 12px",
        display: "flex",
        flexDirection: "column",
        gap: 8,
        overflow: "hidden",
      }}
    >
      {/* Priority stripe — left edge */}
      {card.priority && (
        <span
          aria-hidden
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: 3,
            background: PRIORITY_BG[card.priority],
          }}
        />
      )}

      {/* Title */}
      <div
        style={{
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 13,
          fontWeight: 500,
          color: "var(--ink)",
          lineHeight: 1.3,
        }}
      >
        {card.title}
      </div>

      {/* Footer — assignee + due-date pill (+ optional tag chip) */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <span
          aria-hidden
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 14,
            height: 14,
            borderRadius: 999,
            background: ASSIGNEE_BG[card.assignee.tone],
            color: "var(--paper)",
            fontFamily: "var(--font-mono), monospace",
            fontSize: 8,
            fontWeight: 600,
            letterSpacing: "0.02em",
            flexShrink: 0,
          }}
        >
          {card.assignee.initial}
        </span>
        <span
          style={{
            fontFamily: "var(--font-mono), monospace",
            fontSize: 10,
            color: "var(--slate)",
            letterSpacing: "0.02em",
          }}
        >
          Due {card.due}
        </span>
        {card.hasTag && (
          <>
            <span style={{ flex: 1 }} />
            <span
              aria-hidden
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "2px 8px",
                borderRadius: 999,
                background: "var(--warm-gray-50)",
                border: "1px solid var(--warm-gray-100)",
                fontFamily: "var(--font-mono), monospace",
                fontSize: 9,
                color: "var(--graphite)",
                letterSpacing: "0.04em",
                lineHeight: 1.4,
              }}
            >
              FE
            </span>
          </>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

/** Drop-zone overlays — when ISS-002 is fixed, dashed bands fade in inside
 *  the now-wider column gaps. They sit absolutely over the columns
 *  container; we approximate the gap positions by laying out 3 columns of
 *  equal flex with the fix gap so the bands track the visible gutters. */
function DropZoneOverlays({
  isFixed,
  transition,
  gap,
}: {
  isFixed: boolean;
  transition: Transition;
  gap: number;
}) {
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 88, // toolbar (~32) + filters (~24) + gap (~12) + columns top padding
        bottom: 0,
        pointerEvents: "none",
        display: "flex",
        gap,
      }}
    >
      {[0, 1, 2, 3].map((i) => {
        const isLast = i === 3;
        return (
          <div key={i} style={{ flex: 1, position: "relative" }}>
            {/* Dashed dropzone band sits to the RIGHT of every column except
                the last. It paints into the gap between this column and the
                next. */}
            {!isLast && (
              <motion.div
                initial={{ opacity: isFixed ? 1 : 0 }}
                animate={{ opacity: isFixed ? 1 : 0 }}
                transition={transition}
                style={{
                  position: "absolute",
                  left: "100%",
                  width: gap,
                  top: 0,
                  bottom: 0,
                  border: "1px dashed var(--friction-cool)",
                  borderRadius: 6,
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
