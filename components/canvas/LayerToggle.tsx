"use client";

/**
 * LayerToggle — radio group that swaps the heatmap's data lens.
 *
 * Friction / Rage Clicks / Dead Clicks / Attention. Same canvas, different
 * data selection + palette. Lives between the page tabs and the canvas card.
 *
 * Each pill has a tiny colored dot (6 px) previewing that layer's primary
 * thermal color, so the user knows what they'll see before they click.
 *
 * Real radio group — container role="radiogroup", buttons role="radio",
 * Arrow keys cycle, Enter/Space activates the focused option.
 */

import { useRef } from "react";

export type HeatmapLayerId = "friction" | "rageClicks" | "deadClicks" | "attention";

type Option = {
  id: HeatmapLayerId;
  label: string;
  /** CSS variable that previews this layer's primary thermal color. */
  dotVar: string;
};

const OPTIONS: Option[] = [
  { id: "friction",   label: "Friction",    dotVar: "--friction-hot" },
  { id: "rageClicks", label: "Rage Clicks", dotVar: "--sev-critical" },
  { id: "deadClicks", label: "Dead Clicks", dotVar: "--sev-medium"   },
  { id: "attention",  label: "Attention",   dotVar: "--sev-info"     },
];

type Props = {
  value: HeatmapLayerId;
  onChange: (id: HeatmapLayerId) => void;
};

export function LayerToggle({ value, onChange }: Props) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const focusByIndex = (i: number) => {
    const opt = OPTIONS[(i + OPTIONS.length) % OPTIONS.length];
    refs.current[OPTIONS.indexOf(opt)]?.focus();
    onChange(opt.id);
  };

  return (
    <div
      className="flex items-center gap-3"
      style={{ minHeight: 32 }}
    >
      <span
        aria-hidden
        style={{
          fontFamily: "var(--font-mono), monospace",
          fontSize: 11,
          letterSpacing: "0.10em",
          textTransform: "uppercase",
          color: "var(--slate)",
        }}
      >
        View
      </span>
      <div
        role="radiogroup"
        aria-label="Heatmap layer"
        className="flex items-center gap-1.5"
      >
        {OPTIONS.map((opt, i) => {
          const active = opt.id === value;
          return (
            <button
              key={opt.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={active}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(opt.id)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                  e.preventDefault();
                  focusByIndex(i + 1);
                } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
                  e.preventDefault();
                  focusByIndex(i - 1);
                } else if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  onChange(opt.id);
                }
              }}
              className="layer-pill"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "8px 14px",
                borderRadius: 999,
                border: "1px solid var(--warm-gray-100)",
                background: active ? "var(--ink)" : "transparent",
                color: active ? "var(--paper)" : "var(--graphite)",
                fontFamily: "var(--font-geist), sans-serif",
                fontWeight: 500,
                fontSize: 13,
                lineHeight: 1,
                cursor: "pointer",
                transition:
                  "background 140ms var(--ease-base), color 140ms var(--ease-base), border-color 140ms var(--ease-base)",
              }}
            >
              <span
                aria-hidden
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 999,
                  background: `var(${opt.dotVar})`,
                  display: "inline-block",
                  flexShrink: 0,
                }}
              />
              {opt.label}
            </button>
          );
        })}
      </div>

      <style jsx>{`
        :global(.layer-pill[aria-checked="false"]:hover) {
          background: var(--cream);
          color: var(--ink);
        }
        :global(.layer-pill:focus-visible) {
          outline: 2px solid var(--accent);
          outline-offset: 2px;
        }
      `}</style>
    </div>
  );
}
