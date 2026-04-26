"use client";

/**
 * CompareView — Phase 7c side-by-side broken / fixed compare.
 *
 * Mounts as a fullscreen overlay (position: fixed, inset: 0) over a paper
 * background. The home canvas stays mounted underneath but is pointer-event-
 * disabled by the parent — we don't unmount it so returning to the canvas
 * lands on the same scrubber position with the diagnosis card still open.
 *
 * Layout
 *   ┌───────────────────────────────────────────────────────────────┐
 *   │  ← Back to canvas    KanbanColumn drag targets…           ⤴  │  64 px
 *   │                      KANBANCOLUMN · ISS-002                   │  top bar
 *   ├───────────────────────────────────────────────────────────────┤
 *   │   BEFORE                            AFTER                     │  labels
 *   │  ┌──────────────────┐  ┌──────────────────┐                  │
 *   │  │ wireframe + heat │  │ wireframe + heat │                  │  canvases
 *   │  └──────────────────┘  └──────────────────┘                  │
 *   │  ╭──────── shared scrubber ───────────────────╮              │
 *   │  SESSIONS         TOP SEGMENT          TREND                 │  evidence
 *   │  12.7k → 2.4k     Trackpad 71% → 22%   +23% → −84%           │
 *   └───────────────────────────────────────────────────────────────┘
 *
 * Both canvases drive off the same `currentTime`. The right canvas renders
 * with `fixedIssues={["ISS-002"]}` so the substrate morph + heatmap cooling
 * apply per Phase 5. The left renders broken. Heartbeat is per-zone-phase-
 * offset already so both sides won't strobe in unison.
 *
 * Hot zones are NOT hoverable here — we deliberately drop the diagnosis
 * overlay so the user's attention sticks on the compare itself.
 *
 * Layer is locked from the home view: switching layers happens before
 * entering compare. The current layer travels in via props.
 *
 * Esc closes. Tab cycles back → scrubber → save (placeholder).
 *
 * Enter / exit choreography
 *   Enter (parent fades home; compare itself):
 *     0 ms       overlay opacity 0 → 1 + translateY 12 → 0  (240 ms)
 *     140 ms     scrubber + evidence opacity 0 → 1           (140 ms)
 *   Exit:
 *     0 ms       overlay opacity 1 → 0                       (200 ms)
 *
 * prefers-reduced-motion: snap in / out, no transforms.
 */

import { useEffect, useRef, useState } from "react";
import { useMemo } from "react";
import { ArrowLeft, Camera } from "lucide-react";
import issuesData from "@/data/issues.json";
import { TaskBoardWireframe } from "@/components/wireframes/TaskBoardWireframe";
import { HeatmapLayer, type HotZone, type LayerIntensities } from "@/components/canvas/HeatmapLayer";
import { Scrubber } from "@/components/scrubber/Scrubber";
import type { HeatmapLayerId } from "@/components/canvas/LayerToggle";
import type { Severity } from "@/lib/utils";

type Issue = {
  id: string;
  page: string;
  title: string;
  severity: Severity;
  affectedUsers: number;
  position: { x: number; y: number };
  peakDayOffset: number;
  component: string;
  layerIntensities: LayerIntensities;
};

type Props = {
  /** Issue id under compare. Phase 7c only ships ISS-002. */
  issueId: string;
  /** Active heatmap layer at the moment compare opened — locked here. */
  layer: HeatmapLayerId;
  /** Shared scrubber value (hours ago). Compare mirrors the home value so
   *  closing returns the user to the time they had set. */
  currentTime: number;
  onCurrentTimeChange: (hoursAgo: number) => void;
  onScrubStart?: () => void;
  onScrubEnd?: () => void;
  isDragging?: boolean;
  /** Close the compare view. */
  onClose: () => void;
  reducedMotion?: boolean;
};

const COMPARED_PAGE = "Task Board"; // ISS-002 lives here; Phase 7c is Task Board only.

/** Projected post-fix evidence values. The card-internal evidence strip
 *  uses the same numbers (DiagnosisCard's FIXED_EVIDENCE_BY_ID), but here
 *  we render them larger and as paired before → after triplets. */
const COMPARE_EVIDENCE_BY_ID: Record<
  string,
  Array<{ label: string; before: string; after: string }>
> = {
  "ISS-002": [
    { label: "SESSIONS",    before: "12.7k",         after: "2.4k"   },
    { label: "TOP SEGMENT", before: "Trackpad 71%",  after: "22%"    },
    { label: "TREND",       before: "+23%",          after: "−84%"   },
  ],
};

export function CompareView({
  issueId,
  layer,
  currentTime,
  onCurrentTimeChange,
  onScrubStart,
  onScrubEnd,
  isDragging = false,
  onClose,
  reducedMotion = false,
}: Props) {
  const [mounted, setMounted] = useState(false);
  const [closing, setClosing] = useState(false);
  const titleId = "compare-title";

  // Two-stage open: overlay enters, then scrubber + evidence fade in.
  const [stripVisible, setStripVisible] = useState(reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      setMounted(true);
      setStripVisible(true);
      return;
    }
    const a = requestAnimationFrame(() => setMounted(true));
    const b = window.setTimeout(() => setStripVisible(true), 140);
    return () => {
      cancelAnimationFrame(a);
      window.clearTimeout(b);
    };
  }, [reducedMotion]);

  // Esc → trigger exit. The exit animation runs by switching `closing`,
  // and after 200 ms we tell the parent to unmount us.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        triggerClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // triggerClose is stable enough — its body only references state setters
    // and the prop callback, which React keeps stable across renders here.
  }, []);

  const closeTimerRef = useRef<number | null>(null);
  const triggerClose = () => {
    if (closing) return;
    setClosing(true);
    if (reducedMotion) {
      onClose();
      return;
    }
    closeTimerRef.current = window.setTimeout(onClose, 200);
  };
  useEffect(() => () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
  }, []);

  const issue = useMemo(
    () => (issuesData as Issue[]).find((i) => i.id === issueId) ?? null,
    [issueId],
  );

  const taskBoardZones = useMemo<HotZone[]>(
    () =>
      (issuesData as Issue[])
        .filter((i) => i.page === COMPARED_PAGE)
        .map((i) => ({
          id: i.id,
          severity: i.severity,
          affectedUsers: i.affectedUsers,
          position: i.position,
          peakDayOffset: i.peakDayOffset,
          layerIntensities: i.layerIntensities,
        })),
    [],
  );

  const evidence = COMPARE_EVIDENCE_BY_ID[issueId] ?? [];

  const overlayVisible = mounted && !closing;

  const overlayStyle = reducedMotion
    ? {
        opacity: closing ? 0 : 1,
        transform: "none",
      }
    : {
        opacity: overlayVisible ? 1 : 0,
        transform: overlayVisible ? "translateY(0)" : "translateY(12px)",
        transition:
          "opacity 240ms var(--ease-base), transform 240ms var(--ease-base)" +
          (closing ? "" : ""),
      };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        background: "var(--paper)",
        overflowY: "auto",
        ...(closing && !reducedMotion
          ? {
              opacity: 0,
              transition: "opacity 200ms var(--ease-base)",
            }
          : overlayStyle),
      }}
    >
      <TopBar
        titleId={titleId}
        title={issue?.title ?? "Compare"}
        subtitle={issue ? `${issue.component.toUpperCase()} · ${issue.id}` : ""}
        onBack={triggerClose}
      />

      <div
        style={{
          maxWidth: 1440,
          margin: "0 auto",
          padding: "20px 40px 56px",
        }}
      >
        {/* Two canvases */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            columnGap: 32,
          }}
          className="compare-grid"
        >
          <CompareSide
            label="BEFORE"
            labelColor="var(--slate)"
            zones={taskBoardZones}
            fixedIssues={[]}
            currentTime={currentTime}
            isDragging={isDragging}
            layer={layer}
          />
          <CompareSide
            label="AFTER"
            labelColor="var(--friction-cool)"
            zones={taskBoardZones}
            fixedIssues={[issueId]}
            currentTime={currentTime}
            isDragging={isDragging}
            layer={layer}
          />
        </div>

        {/* Shared scrubber + evidence — fades in 140 ms after the canvases land */}
        <div
          style={{
            marginTop: 20,
            opacity: stripVisible && !closing ? 1 : 0,
            transition: reducedMotion
              ? "none"
              : "opacity 220ms var(--ease-base)",
          }}
        >
          <Scrubber
            value={currentTime}
            onChange={onCurrentTimeChange}
            onDragStart={onScrubStart}
            onDragEnd={onScrubEnd}
          />

          {evidence.length > 0 && (
            <EvidenceCompareStrip rows={evidence} />
          )}
        </div>
      </div>

      <style jsx>{`
        @media (max-width: 1279px) {
          :global(.compare-grid) {
            grid-template-columns: 1fr !important;
            row-gap: 32px;
          }
        }
      `}</style>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function TopBar({
  titleId,
  title,
  subtitle,
  onBack,
}: {
  titleId: string;
  title: string;
  subtitle: string;
  onBack: () => void;
}) {
  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        height: 64,
        background: "var(--paper)",
        borderBottom: "1px solid var(--warm-gray-50)",
        display: "grid",
        gridTemplateColumns: "1fr auto 1fr",
        alignItems: "center",
        padding: "0 32px",
        zIndex: 1,
      }}
    >
      {/* Left — back */}
      <div style={{ justifySelf: "start" }}>
        <button
          type="button"
          onClick={onBack}
          className="compare-back"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            background: "transparent",
            border: 0,
            padding: "8px 12px 8px 8px",
            borderRadius: 999,
            cursor: "pointer",
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 13,
            fontWeight: 500,
            color: "var(--graphite)",
            transition: "background 120ms var(--ease-base), color 120ms var(--ease-base)",
          }}
        >
          <ArrowLeft size={16} strokeWidth={1.8} aria-hidden />
          Back to canvas
        </button>
      </div>

      {/* Center — title + subtitle */}
      <div style={{ textAlign: "center", justifySelf: "center" }}>
        <h2
          id={titleId}
          style={{
            margin: 0,
            fontFamily: "var(--font-geist), sans-serif",
            fontWeight: 600,
            fontSize: 16,
            lineHeight: 1.2,
            color: "var(--ink)",
            display: "-webkit-box",
            WebkitLineClamp: 1,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            maxWidth: 720,
          }}
        >
          {title}
        </h2>
        <div
          style={{
            marginTop: 2,
            fontFamily: "var(--font-mono), monospace",
            fontSize: 11,
            letterSpacing: "0.08em",
            color: "var(--slate)",
          }}
        >
          {subtitle}
        </div>
      </div>

      {/* Right — placeholder share/save (inert) */}
      <div style={{ justifySelf: "end" }}>
        <button
          type="button"
          aria-label="Save view (coming soon)"
          tabIndex={0}
          className="compare-share"
          disabled
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            background: "transparent",
            border: 0,
            padding: 8,
            borderRadius: 8,
            cursor: "not-allowed",
            color: "var(--slate)",
          }}
        >
          <Camera size={16} strokeWidth={1.8} aria-hidden />
        </button>
      </div>

      <style jsx>{`
        :global(.compare-back:hover) {
          background: var(--warm-gray-50);
          color: var(--ink);
        }
        :global(.compare-back:focus-visible) {
          outline: 2px solid var(--accent);
          outline-offset: 2px;
        }
      `}</style>
    </header>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function CompareSide({
  label,
  labelColor,
  zones,
  fixedIssues,
  currentTime,
  isDragging,
  layer,
}: {
  label: string;
  labelColor: string;
  zones: HotZone[];
  fixedIssues: string[];
  currentTime: number;
  isDragging: boolean;
  layer: HeatmapLayerId;
}) {
  return (
    <div>
      <div
        style={{
          fontFamily: "var(--font-mono), monospace",
          fontSize: 11,
          letterSpacing: "0.10em",
          color: labelColor,
          marginBottom: 10,
        }}
      >
        {label}
      </div>
      <div
        style={{
          position: "relative",
          background: "var(--cream)",
          borderRadius: "var(--radius-lg)",
          boxShadow: "var(--shadow-card)",
          aspectRatio: "16 / 10",
          overflow: "hidden",
        }}
      >
        {/* Same inset as TaskBoardSubstrate so the wireframe + heatmap
            footprint matches the home canvas pixel-for-pixel proportionally. */}
        <div style={{ position: "absolute", inset: 32 }}>
          <div style={{ position: "absolute", inset: 0 }}>
            <TaskBoardWireframe fixedIssues={fixedIssues} />
          </div>
          <HeatmapLayer
            zones={zones}
            currentTime={currentTime}
            isDragging={isDragging}
            fixedIssues={fixedIssues}
            layer={layer}
          />
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function EvidenceCompareStrip({
  rows,
}: {
  rows: Array<{ label: string; before: string; after: string }>;
}) {
  return (
    <div
      style={{
        marginTop: 24,
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        columnGap: 32,
      }}
    >
      {rows.map((r, i) => (
        <div
          key={r.label}
          style={{
            paddingLeft: i === 0 ? 0 : 24,
            borderLeft: i === 0 ? "none" : "1px solid var(--warm-gray-50)",
          }}
        >
          <div
            style={{
              fontFamily: "var(--font-mono), monospace",
              fontSize: 11,
              letterSpacing: "0.10em",
              color: "var(--slate)",
              marginBottom: 8,
            }}
          >
            {r.label}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <span
              style={{
                fontFamily: "var(--font-geist), sans-serif",
                fontSize: 18,
                fontWeight: 500,
                color: "var(--ink)",
                letterSpacing: "-0.005em",
              }}
            >
              {r.before}
            </span>
            <span
              aria-hidden
              style={{
                fontFamily: "var(--font-geist), sans-serif",
                fontSize: 16,
                fontWeight: 500,
                color: "var(--friction-cool)",
              }}
            >
              →
            </span>
            <span
              style={{
                fontFamily: "var(--font-geist), sans-serif",
                fontSize: 18,
                fontWeight: 500,
                color: "var(--ink)",
                letterSpacing: "-0.005em",
              }}
            >
              {r.after}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
