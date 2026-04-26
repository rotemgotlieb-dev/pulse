"use client";

/**
 * TaskBoardWireframe — procedural SVG substrate.
 *
 * Phase 5: animatable. Accepts `fixedIssues: string[]`. When `"ISS-002"` is
 * present the column gap morphs from `BROKEN_GAP` (narrow → "drop zones too
 * narrow" friction) to `FIXED_GAP` (24 px → Fitts's-Law-compliant) over
 * 720 ms with the contract's base ease, and dashed drop-zone overlays fade
 * in inside the now-wider gaps.
 *
 * The wireframe is the SUBSTRATE. It should look designed but recede so the
 * heatmap painted on top reads as the figure. ViewBox is 1000 × 625 (16:10)
 * so the heatmap can use 0–100 % positions and land plausibly on UI elements.
 *
 * No real text — all "lorem" content is drawn as rounded bars at 35 % slate.
 * No hex literals — every paint is a CSS variable.
 */

import { motion, useReducedMotion, type Transition } from "motion/react";
import type { CSSProperties } from "react";

type R = { x: number; y: number; w: number; h: number; r?: number };

const BROKEN_GAP = 8;
const FIXED_GAP = 24;
const FIRST_COL_X = 24;
const COLUMN_W = 220;
const COLUMN_TOP = 88;
const COLUMN_BOTTOM = 605;
const COLUMN_HEIGHT = COLUMN_BOTTOM - COLUMN_TOP;

const TEXT_FILL = "var(--slate)";
const TEXT_OPACITY = 0.35;
const STROKE = "var(--warm-gray-100)";
const COL_BG = "var(--warm-gray-50)";
const CARD_BG = "var(--cream)";

const MORPH_TRANSITION: Transition = {
  duration: 0.72,
  ease: [0.32, 0.72, 0, 1],
};

/* Each column gets a mix of card heights so the board looks alive. */
const COLUMN_CARDS: R[][] = [
  [
    { x: 12, y: 12, w: 196, h: 84 },
    { x: 12, y: 108, w: 196, h: 64 },
    { x: 12, y: 184, w: 196, h: 96 },
    { x: 12, y: 292, w: 196, h: 72 },
  ],
  [
    { x: 12, y: 12, w: 196, h: 72 },
    { x: 12, y: 96, w: 196, h: 104 },
    { x: 12, y: 212, w: 196, h: 60 },
    { x: 12, y: 284, w: 196, h: 88 },
    { x: 12, y: 384, w: 196, h: 72 },
  ],
  [
    { x: 12, y: 12, w: 196, h: 92 },
    { x: 12, y: 116, w: 196, h: 76 },
    { x: 12, y: 204, w: 196, h: 68 },
    { x: 12, y: 284, w: 196, h: 96 },
  ],
  [
    { x: 12, y: 12, w: 196, h: 64 },
    { x: 12, y: 88, w: 196, h: 104 },
    { x: 12, y: 204, w: 196, h: 80 },
  ],
];

function columnXAt(i: number, gap: number) {
  return FIRST_COL_X + i * (COLUMN_W + gap);
}

function TextBar({ x, y, w, h = 6, opacity = TEXT_OPACITY }: R & { opacity?: number }) {
  return <rect x={x} y={y} width={w} height={h} rx={h / 2} ry={h / 2} fill={TEXT_FILL} opacity={opacity} />;
}

function Pill({ x, y, w, h }: R) {
  return (
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx={h / 2}
      ry={h / 2}
      fill={COL_BG}
      stroke={STROKE}
      strokeWidth={1}
    />
  );
}

function Card({ x, y, w, h, hasTag }: R & { hasTag?: boolean }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect
        x={0}
        y={0}
        width={w}
        height={h}
        rx={8}
        ry={8}
        fill={CARD_BG}
        stroke={STROKE}
        strokeWidth={1}
      />
      {/* title bar */}
      <TextBar x={12} y={14} w={Math.min(w - 24, 60 + (h % 40) * 2)} h={6} opacity={0.55} />
      {/* secondary line */}
      <TextBar x={12} y={28} w={Math.min(w - 36, 100 + (h % 30) * 2)} />
      {h >= 80 && <TextBar x={12} y={42} w={Math.min(w - 48, 80 + (h % 20) * 2)} />}
      {/* meta footer */}
      <TextBar x={12} y={h - 16} w={28} h={5} opacity={0.4} />
      <TextBar x={48} y={h - 16} w={20} h={5} opacity={0.4} />
      {hasTag && (
        <rect
          x={w - 50}
          y={h - 22}
          width={38}
          height={14}
          rx={7}
          ry={7}
          fill={COL_BG}
          stroke={STROKE}
          strokeWidth={1}
        />
      )}
    </g>
  );
}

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
  const cols = [0, 1, 2, 3].map((i) => columnXAt(i, gap));

  return (
    <svg
      viewBox="0 0 1000 625"
      preserveAspectRatio="none"
      width="100%"
      height="100%"
      style={style}
      aria-hidden
    >
      {/* ─── Toolbar ─── */}
      <g>
        <Pill x={24} y={20} w={72} h={28} />
        <Pill x={104} y={20} w={56} h={28} />
        <Pill x={168} y={20} w={88} h={28} />
        <rect
          x={400}
          y={20}
          width={220}
          height={28}
          rx={14}
          ry={14}
          fill={CARD_BG}
          stroke={STROKE}
          strokeWidth={1}
        />
        <TextBar x={416} y={30} w={120} opacity={0.3} />
        <Pill x={760} y={20} w={108} h={28} />
        <Pill x={880} y={20} w={96} h={28} />
        <line x1={0} y1={64} x2={1000} y2={64} stroke={STROKE} strokeWidth={1} />
      </g>

      {/* ─── Drop-zone overlays (between columns; visible when fix is on) ─── */}
      {[0, 1, 2].map((i) => {
        const dzX = cols[i] + COLUMN_W;
        const dzW = cols[i + 1] - dzX;
        return (
          <motion.rect
            key={`dropzone-${i}`}
            y={COLUMN_TOP}
            height={COLUMN_HEIGHT}
            rx={6}
            ry={6}
            fill="transparent"
            stroke="var(--friction-cool)"
            strokeWidth={1}
            strokeDasharray="4 4"
            initial={{ x: dzX, width: dzW, opacity: isFixed ? 1 : 0 }}
            animate={{ x: dzX, width: dzW, opacity: isFixed ? 1 : 0 }}
            transition={transition}
          />
        );
      })}

      {/* ─── Columns ─── */}
      {cols.map((cx, i) => (
        <motion.g
          key={i}
          initial={{ x: cx, y: COLUMN_TOP }}
          animate={{ x: cx, y: COLUMN_TOP }}
          transition={transition}
        >
          {/* column body */}
          <rect
            x={0}
            y={0}
            width={COLUMN_W}
            height={COLUMN_HEIGHT}
            rx={10}
            ry={10}
            fill={COL_BG}
            stroke={STROKE}
            strokeWidth={1}
          />
          {/* fix-state inset affordance — subtle dashed border on column body */}
          <motion.rect
            x={3}
            y={3}
            width={COLUMN_W - 6}
            height={COLUMN_HEIGHT - 6}
            rx={8}
            ry={8}
            fill="transparent"
            stroke="var(--friction-cool)"
            strokeOpacity={0.5}
            strokeWidth={1}
            strokeDasharray="3 5"
            initial={{ opacity: isFixed ? 1 : 0 }}
            animate={{ opacity: isFixed ? 1 : 0 }}
            transition={transition}
          />
          {/* column header — label bar + count chip */}
          <TextBar x={16} y={-22} w={56 + i * 6} h={7} opacity={0.6} />
          <rect
            x={COLUMN_W - 36}
            y={-30}
            width={22}
            height={16}
            rx={8}
            ry={8}
            fill={CARD_BG}
            stroke={STROKE}
            strokeWidth={1}
          />
          {/* cards */}
          {COLUMN_CARDS[i].map((card, j) => (
            <Card
              key={j}
              x={card.x}
              y={card.y}
              w={card.w}
              h={card.h}
              hasTag={(i + j) % 3 === 0}
            />
          ))}
        </motion.g>
      ))}
    </svg>
  );
}
