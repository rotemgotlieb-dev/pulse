"use client";

/**
 * LayerToggle — radio group that swaps the heatmap's data lens.
 *
 * F2 (Task 3.4) upgrades the pill row to a 4-card preview grid: each
 * card renders a categorically distinct preview tile matching the
 * canvas primitive it selects, so the user sees what a lens looks like
 * BEFORE clicking (design-thinking rule 4: layered views must be
 * categorically distinct).
 *
 *   Friction  → radial thermal bloom
 *   Rage      → sharp dots with red ring halos
 *   Dead      → grayscale voids + 45° hatching
 *   Attention → horizontal blue gaze gradient
 *
 * Semantics unchanged from the original (homegrown, preserved per the
 * standing rule): container role="radiogroup", cards role="radio",
 * roving tabindex, arrow keys cycle, Enter/Space activates. The preview
 * tiles are aria-hidden — the label text carries the meaning.
 */

import { useRef } from "react";

export type HeatmapLayerId = "friction" | "rageClicks" | "deadClicks" | "attention";

type Option = {
  id: HeatmapLayerId;
  label: string;
  /** CSS variable previewing this layer's primary thermal color. */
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
      role="radiogroup"
      aria-label="Heatmap layer"
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(4, minmax(92px, 1fr))",
        gap: 6,
      }}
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
            className="layer-card"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 4,
              padding: 8,
              borderRadius: 8,
              border: active
                ? "1px solid var(--ink)"
                : "1px solid var(--warm-gray-50)",
              boxShadow: active ? "inset 0 0 0 1px var(--ink)" : "none",
              background: "var(--cream)",
              cursor: "pointer",
              textAlign: "left",
              transition:
                "border-color 140ms var(--ease-base), box-shadow 140ms var(--ease-base)",
            }}
          >
            <span
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                fontFamily: "var(--font-geist), sans-serif",
                fontSize: 11,
                fontWeight: 600,
                lineHeight: 1,
                color: "var(--ink)",
                whiteSpace: "nowrap",
              }}
            >
              <span
                aria-hidden
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 999,
                  background: `var(${opt.dotVar})`,
                  flexShrink: 0,
                }}
              />
              {opt.label}
            </span>
            <span aria-hidden className={`layer-preview preview-${opt.id}`} />
          </button>
        );
      })}

      <style jsx>{`
        :global(.layer-card:hover) {
          border-color: var(--warm-gray-100);
        }
        :global(.layer-card[aria-checked="true"]:hover) {
          border-color: var(--ink);
        }
        :global(.layer-card:focus-visible) {
          outline: 2px solid var(--accent-stroke);
          outline-offset: 2px;
        }
        :global(.layer-preview) {
          display: block;
          height: 36px;
          border-radius: 5px;
          background: var(--paper);
          position: relative;
          overflow: hidden;
        }
        :global(.preview-friction) {
          background:
            radial-gradient(
              ellipse at 35% 50%,
              rgba(240, 120, 86, 0.7),
              transparent 60%
            ),
            radial-gradient(
              ellipse at 70% 45%,
              rgba(245, 179, 74, 0.5),
              transparent 60%
            ),
            var(--paper);
        }
        :global(.preview-rageClicks)::before,
        :global(.preview-rageClicks)::after {
          content: "";
          position: absolute;
          width: 4px;
          height: 4px;
          background: var(--sev-critical);
          border-radius: 50%;
        }
        :global(.preview-rageClicks)::before {
          left: 30%;
          top: 50%;
          box-shadow: 0 0 0 3px rgba(201, 62, 62, 0.25);
        }
        :global(.preview-rageClicks)::after {
          left: 60%;
          top: 35%;
          box-shadow: 0 0 0 5px rgba(201, 62, 62, 0.3);
        }
        :global(.preview-deadClicks) {
          background:
            radial-gradient(
              circle at 25% 50%,
              var(--warm-gray-100) 0 8%,
              transparent 30%
            ),
            radial-gradient(
              circle at 65% 45%,
              var(--warm-gray-100) 0 12%,
              transparent 40%
            ),
            var(--paper);
          opacity: 0.85;
        }
        :global(.preview-deadClicks)::after {
          content: "";
          position: absolute;
          inset: 0;
          background: repeating-linear-gradient(
            45deg,
            transparent 0 5px,
            rgba(143, 143, 158, 0.06) 5px 6px
          );
        }
        :global(.preview-attention) {
          background:
            linear-gradient(
              90deg,
              transparent,
              rgba(91, 140, 255, 0.25),
              rgba(91, 140, 255, 0.5),
              rgba(91, 140, 255, 0.25),
              transparent
            ),
            var(--paper);
        }
      `}</style>
    </div>
  );
}
