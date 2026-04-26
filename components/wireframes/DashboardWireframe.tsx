"use client";

/**
 * DashboardWireframe — analytics dashboard skeleton.
 *
 * Top: 4 metric cards (label + big number placeholder + tiny sparkline).
 * Middle row: a wide chart panel (60% of width) with a ghost polyline drawn
 * through it, plus an activity feed on the right (3 stacked rows; each is a
 * dot + two text bars).
 *
 * Hot zones land on a metric card, on the chart, and in the corner where
 * the notification badge lives.
 *
 * Phase 9: morphs for ISS-011 (widget arrangement persistence affordance).
 * When `"ISS-011"` is in `fixedIssues`, each metric card surfaces a small
 * Pin icon top-right and a persistence chip slides up + fades in below the
 * metrics row ("Layout preferences saved · Auto-restoring on next visit"
 * with a Check icon in --friction-cool). Shared MORPH_TRANSITION (720 ms,
 * ease [0.32, 0.72, 0, 1]).
 */

import { motion, useReducedMotion, type Transition } from "motion/react";
import { Pin, Check } from "lucide-react";
import type { CSSProperties } from "react";
import { WireframeBar, WireframeCard } from "./wireframePrimitives";

const MORPH_TRANSITION: Transition = {
  duration: 0.72,
  ease: [0.32, 0.72, 0, 1],
};

function MetricCard({
  isFixed,
  transition,
}: {
  isFixed: boolean;
  transition: Transition;
}) {
  return (
    <WireframeCard padding={16} style={{ minWidth: 0, position: "relative" }}>
      {/* Pin icon — fades in on fix, top-right */}
      <motion.span
        aria-hidden
        initial={{ opacity: isFixed ? 1 : 0 }}
        animate={{ opacity: isFixed ? 1 : 0 }}
        transition={transition}
        style={{
          position: "absolute",
          top: 10,
          right: 10,
          color: "var(--slate)",
          display: "inline-flex",
          pointerEvents: "none",
        }}
      >
        <Pin size={12} strokeWidth={1.6} />
      </motion.span>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <WireframeBar width="55%" height={6} opacity={0.5} />
        <WireframeBar width="40%" height={20} opacity={0.7} />
        <Sparkline />
      </div>
    </WireframeCard>
  );
}

function Sparkline() {
  return (
    <svg
      viewBox="0 0 100 24"
      preserveAspectRatio="none"
      style={{ width: "100%", height: 24, opacity: 0.45 }}
      aria-hidden
    >
      <polyline
        points="0,18 12,16 24,12 36,14 48,10 60,7 72,9 84,5 100,3"
        fill="none"
        stroke="var(--accent)"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChartPanel() {
  return (
    <WireframeCard padding={20} style={{ flex: 1, minWidth: 0 }}>
      <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <WireframeBar width={120} height={10} opacity={0.55} />
          <WireframeBar width={64} height={8} opacity={0.35} />
        </div>
        <div
          style={{
            flex: 1,
            position: "relative",
            background:
              "linear-gradient(to top, var(--warm-gray-50) 0%, transparent 100%)",
            borderRadius: 6,
            minHeight: 120,
          }}
        >
          <svg
            viewBox="0 0 600 200"
            preserveAspectRatio="none"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
            aria-hidden
          >
            <polyline
              points="0,160 60,140 120,150 180,110 240,120 300,80 360,90 420,60 480,70 540,40 600,50"
              fill="none"
              stroke="var(--graphite)"
              strokeWidth={1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.55}
            />
            <polyline
              points="0,160 60,140 120,150 180,110 240,120 300,80 360,90 420,60 480,70 540,40 600,50 600,200 0,200"
              fill="var(--accent)"
              opacity={0.06}
              stroke="none"
            />
          </svg>
        </div>
      </div>
    </WireframeCard>
  );
}

function ActivityFeed() {
  return (
    <WireframeCard padding={16} style={{ width: 220, flexShrink: 0 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <WireframeBar width="50%" height={8} opacity={0.55} />
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: 999,
                background: i === 0 ? "var(--accent)" : "var(--warm-gray-100)",
                flexShrink: 0,
              }}
            />
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 5 }}>
              <WireframeBar width="80%" height={6} opacity={0.45} />
              <WireframeBar width="55%" height={5} opacity={0.3} />
            </div>
          </div>
        ))}
      </div>
    </WireframeCard>
  );
}

export function DashboardWireframe({
  fixedIssues = [],
}: {
  fixedIssues?: string[];
}) {
  const reducedMotion = useReducedMotion();
  const transition: Transition = reducedMotion ? { duration: 0 } : MORPH_TRANSITION;
  const isFixed = fixedIssues.includes("ISS-011");

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        gap: 16,
      }}
    >
      {/* Top — 4 metric cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 16,
        }}
      >
        <MetricCard isFixed={isFixed} transition={transition} />
        <MetricCard isFixed={isFixed} transition={transition} />
        <MetricCard isFixed={isFixed} transition={transition} />
        <MetricCard isFixed={isFixed} transition={transition} />
      </div>

      {/* Persistence chip — slides up 8 px + fades in on fix. Reserved space
          (height: 26 px regardless) so the chart row doesn't reflow. */}
      <PersistenceChip isFixed={isFixed} transition={transition} />

      {/* Middle — chart + activity feed */}
      <div style={{ display: "flex", gap: 16, flex: 1, minHeight: 0 }}>
        <ChartPanel />
        <ActivityFeed />
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function PersistenceChip({
  isFixed,
  transition,
}: {
  isFixed: boolean;
  transition: Transition;
}) {
  // Reserve a fixed-height slot so toggling the chip doesn't reflow the chart.
  const slotStyle: CSSProperties = {
    height: 26,
    display: "flex",
    alignItems: "center",
  };
  return (
    <div style={slotStyle}>
      <motion.div
        initial={{ opacity: isFixed ? 1 : 0, y: isFixed ? 0 : 8 }}
        animate={{ opacity: isFixed ? 1 : 0, y: isFixed ? 0 : 8 }}
        transition={transition}
        aria-hidden
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          background: "var(--warm-gray-50)",
          border: "1px solid var(--warm-gray-100)",
          borderRadius: 999,
          padding: "4px 10px",
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 11,
          color: "var(--graphite)",
          lineHeight: 1.2,
          pointerEvents: "none",
        }}
      >
        <Check size={12} strokeWidth={2} style={{ color: "var(--friction-cool)" }} />
        Layout preferences saved · Auto-restoring on next visit
      </motion.div>
    </div>
  );
}
