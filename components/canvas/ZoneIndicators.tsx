"use client";

/**
 * ZoneIndicators — one small marker per hot zone, anchored to the static
 * `issue.position` coordinates. Sits above the HeatmapLayer canvas (which
 * paints heartbeat-modulated blooms) and below the DiagnosisOverlay (hit
 * targets + leader line + card).
 *
 * Bound to `issue.position` ONLY. The bloom's heartbeat modulates radius
 * and opacity, but the indicator must never inherit that motion — its
 * job is to be a stable, readable anchor that says "an issue lives here."
 *
 * Layer participation: dot opacity scales with the active layer's per-zone
 * `layerIntensities[currentLayer]`. Below `MIN_VISIBLE_INTENSITY` (0.05)
 * the dot is fully hidden — matches the bloom's bail-out so a zone that
 * is invisible on a layer doesn't read as "no signal" with a contradicting
 * indicator. The transition uses `LAYER_FADE_MS` (200 ms) — half the
 * heatmap's palette cross-fade so the dot fades a touch ahead of the
 * bloom, never lingering after the heat is gone.
 */

import type { LayerIntensities } from "./HeatmapLayer";
import type { HeatmapLayerId } from "./LayerToggle";

export type IndicatorZone = {
  id: string;
  position: { x: number; y: number };
  layerIntensities: LayerIntensities;
};

const MIN_VISIBLE_INTENSITY = 0.05;
const LAYER_FADE_MS = 200;

type Props = {
  zones: IndicatorZone[];
  layer: HeatmapLayerId;
};

export function ZoneIndicators({ zones, layer }: Props) {
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
      }}
    >
      {zones.map((z) => {
        const raw = z.layerIntensities[layer] ?? 0;
        const clamped = Math.max(0, Math.min(1, raw));
        const opacity = clamped < MIN_VISIBLE_INTENSITY ? 0 : clamped;
        return (
          <span
            key={z.id}
            data-zone-indicator-id={z.id}
            style={{
              position: "absolute",
              left: `${z.position.x}%`,
              top: `${z.position.y}%`,
              width: 6,
              height: 6,
              transform: "translate(-50%, -50%)",
              borderRadius: 999,
              background: "var(--ink)",
              boxShadow: "0 0 0 1.5px var(--paper)",
              opacity,
              transition: `opacity ${LAYER_FADE_MS}ms var(--ease-base)`,
              willChange: "opacity",
            }}
          />
        );
      })}
    </div>
  );
}
