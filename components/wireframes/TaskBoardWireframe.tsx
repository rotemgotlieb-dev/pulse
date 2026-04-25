/**
 * TaskBoardWireframe — procedural SVG substrate.
 *
 * The wireframe is the SUBSTRATE. It should look designed but recede so the
 * heatmap painted on top reads as the figure. ViewBox is 1000×625 (16:10) so
 * the heatmap can use 0–100 % positions and land plausibly on UI elements.
 *
 * No real text — all "lorem" content is drawn as rounded bars at 35 % slate.
 * No hex literals — every paint is a CSS variable.
 */

import type { CSSProperties } from "react";

type R = { x: number; y: number; w: number; h: number; r?: number };

const COLUMN_X = [24, 268, 512, 756];     // 4 columns, 220px wide, 24px gap
const COLUMN_W = 220;
const COLUMN_TOP = 88;                     // headers start here
const COLUMN_BOTTOM = 605;
const TEXT_FILL = "var(--slate)";
const TEXT_OPACITY = 0.35;
const STROKE = "var(--warm-gray-100)";
const COL_BG = "var(--warm-gray-50)";
const CARD_BG = "var(--cream)";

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

export function TaskBoardWireframe({ style }: { style?: CSSProperties }) {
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
        {/* left button cluster */}
        <Pill x={24} y={20} w={72} h={28} />
        <Pill x={104} y={20} w={56} h={28} />
        <Pill x={168} y={20} w={88} h={28} />
        {/* search */}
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
        {/* right buttons (filter dropdown lives at ~90 % x — see ISS-008) */}
        <Pill x={760} y={20} w={108} h={28} />
        <Pill x={880} y={20} w={96} h={28} />
        {/* hairline divider under toolbar */}
        <line x1={0} y1={64} x2={1000} y2={64} stroke={STROKE} strokeWidth={1} />
      </g>

      {/* ─── Columns ─── */}
      {COLUMN_X.map((cx, i) => (
        <g key={i} transform={`translate(${cx}, ${COLUMN_TOP})`}>
          {/* column body */}
          <rect
            x={0}
            y={0}
            width={COLUMN_W}
            height={COLUMN_BOTTOM - COLUMN_TOP}
            rx={10}
            ry={10}
            fill={COL_BG}
            stroke={STROKE}
            strokeWidth={1}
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
        </g>
      ))}
    </svg>
  );
}
