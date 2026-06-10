"use client";

/**
 * HeatmapLayer — canvas-based thermal heatmap layered over the wireframe.
 *
 * Why canvas over CSS gradients: CSS radial-gradients don't composite cleanly
 * with SVG underneath on light backgrounds and they can't be perceptually
 * interpolated. We sample the friction LUT in OKLab, then feed those samples
 * to native CanvasGradient — the linear segments between many OKLab-correct
 * stops approximate true OKLab interpolation visually.
 *
 * Composition: default `source-over`. The spec said "additively" but `lighter`
 * pushes overlapping zones toward white, which inverts the thermal metaphor —
 * overlapping heat sources should look HOTTER (deeper red), not paler. With
 * `source-over` plus alpha-tapered radials, overlap reads correctly on the
 * mix-blend-mode: multiply layer above the wireframe.
 *
 * Heartbeat: rAF loop, sine-driven scale (1.00–1.03) + opacity (0.92–1.00),
 * 2.4 s loop, per-zone phase offset hashed from issue.id so zones don't sync.
 * `prefers-reduced-motion: reduce` → render once at the cycle midpoint.
 *
 * Time morph (Phase 3): each zone has a peak day hashed from its id. Target
 * intensity is a gaussian over hoursAgo with σ = 18 h (sharp enough that a
 * day-wide drag visibly blooms / fades a zone). Off-peak floor is 0.15 so
 * zones never fully disappear. During scrubber drag we render the target
 * directly; on release we lerp displayed → target with τ ≈ 40 ms (≈120 ms
 * to settle), composing on top of the heartbeat.
 */

import { useEffect, useRef } from "react";
import { severityIntensity, type Severity } from "@/lib/utils";
import { peakDayToHoursAgo, SIGMA_HOURS } from "@/lib/scrubberMetrics";
import type { HeatmapLayerId } from "./LayerToggle";

export type LayerIntensities = {
  friction: number;
  rageClicks: number;
  deadClicks: number;
  attention: number;
};

export type HotZone = {
  id: string;
  severity: Severity;
  affectedUsers: number;
  /** 0–100 percentages relative to the heatmap container. */
  position: { x: number; y: number };
  /** Day this zone peaks. 0 = leftmost (6 days ago), 6 = rightmost (today). */
  peakDayOffset: number;
  /** Per-layer multiplier (0–1). 0 means "do not show on this layer". */
  layerIntensities: LayerIntensities;
};

type Props = {
  zones: HotZone[];
  /** Hours ago: 0 = now (rightmost on the scrubber), 168 = 7 days ago. */
  currentTime?: number;
  /** True while the user is dragging the scrubber — disables intensity easing. */
  isDragging?: boolean;
  /** Issue ids whose zones should render in the cooled (post-fix) state. */
  fixedIssues?: string[];
  /** Active heatmap layer. Defaults to friction (the original behavior). */
  layer?: HeatmapLayerId;
  /** Range of zone radii in CSS pixels, scaled by affectedUsers in the set. */
  minRadius?: number;
  maxRadius?: number;
};

/* ─────────────────────────────────────────────────────────────────────────
   OKLab ⇄ sRGB. Björn Ottosson's published coefficients.
   ───────────────────────────────────────────────────────────────────────── */

type RGB = [number, number, number]; // 0–255
type OKLab = [number, number, number]; // L, a, b

function srgbToLinear(c: number): number {
  const u = c / 255;
  return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4);
}
function linearToSrgb(c: number): number {
  const u = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return Math.round(Math.min(1, Math.max(0, u)) * 255);
}

function rgbToOKLab([r, g, b]: RGB): OKLab {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);
  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;
  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);
  return [
    0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
    1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
    0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_,
  ];
}

function oklabToRGB([L, a, b]: OKLab): RGB {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  return [
    linearToSrgb(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    linearToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    linearToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s),
  ];
}

function hexToRGB(hex: string): RGB {
  const h = hex.trim().replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

/* Build a 256-entry RGB LUT by piecewise OKLab interpolation across N anchors. */
function buildLUT(anchorsHex: string[]): RGB[] {
  const anchorsLab = anchorsHex.map((h) => rgbToOKLab(hexToRGB(h)));
  const lut: RGB[] = new Array(256);
  const segs = anchorsLab.length - 1;
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    const sf = t * segs;
    const seg = Math.min(segs - 1, Math.floor(sf));
    const local = sf - seg;
    const A = anchorsLab[seg];
    const B = anchorsLab[seg + 1];
    lut[i] = oklabToRGB([
      A[0] + (B[0] - A[0]) * local,
      A[1] + (B[1] - A[1]) * local,
      A[2] + (B[2] - A[2]) * local,
    ]);
  }
  return lut;
}

/* Read the four --friction-* tokens from :root. Falls back to spec values. */
function readFrictionAnchors(): string[] {
  if (typeof window === "undefined") {
    return ["#6FCFBF", "#F5B34A", "#F07856", "#C93E3E"];
  }
  const cs = getComputedStyle(document.documentElement);
  const read = (k: string, fb: string) => (cs.getPropertyValue(k).trim() || fb);
  return [
    read("--friction-cool",   "#6FCFBF"),
    read("--friction-warm",   "#F5B34A"),
    read("--friction-hot",    "#F07856"),
    read("--friction-molten", "#C93E3E"),
  ];
}

/* Per-layer 4-stop palettes. Cool/light at index 0 (low intensity), the
   layer's defining color at index 3 (peak). All sampled in OKLab so the
   midtones don't pass through gray. The Friction palette is read from
   :root tokens; the click/attention palettes are heatmap-internal. */
const RAGE_ANCHORS      = ["#FCDADA", "#F7857F", "#DD3F3F", "#6B1414"];
const DEAD_ANCHORS      = ["#FFF6E0", "#F8C969", "#E08F1A", "#8A4F00"];
const ATTENTION_ANCHORS = ["#E0EFFB", "#6B9DDB", "#4F7BD9", "#14224F"];

function buildLayerLut(layer: HeatmapLayerId): RGB[] {
  switch (layer) {
    case "rageClicks": return buildLUT(RAGE_ANCHORS);
    case "deadClicks": return buildLUT(DEAD_ANCHORS);
    case "attention":  return buildLUT(ATTENTION_ANCHORS);
    case "friction":
    default:           return buildLUT(readFrictionAnchors());
  }
}

/* Cheap deterministic hash; reused for phase + peak-day derivation. */
function hashId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return h >>> 0;
}
function phaseFromId(id: string): number {
  return (hashId(id) % 1000) / 1000;
}

/* Linear remap: clamp(input ∈ [iMin, iMax]) → [oMin, oMax]. */
function remap(v: number, iMin: number, iMax: number, oMin: number, oMax: number) {
  if (iMax === iMin) return (oMin + oMax) / 2;
  const t = Math.min(1, Math.max(0, (v - iMin) / (iMax - iMin)));
  return oMin + t * (oMax - oMin);
}

// SIGMA_HOURS imported from lib/scrubberMetrics — the canonical gaussian
// width shared with computeIntensityDelta so badge and canvas can't drift.
const INTENSITY_FLOOR = 0.15;
const INTENSITY_CEIL = 1.0;
const EASE_TAU_S = 0.04; // ≈120 ms to settle (3 τ ⇒ 95 %)
/** Cooling/warming follows the morph: τ ≈ 240 ms ⇒ 95 % settle in ~720 ms. */
const FIX_TAU_S = 0.24;
const FIX_COOL_FACTOR = 0.15; // post-fix multiplier on rendered intensity
/** Cross-fade duration when switching layers. Palettes + per-zone layer
 *  multipliers interpolate together over this window. */
const LAYER_BLEND_MS = 400;
/** Below this displayed intensity, skip the gradient entirely. Keeps zones
 *  with layerIntensity ≈ 0 from painting at all (the spec says 0 = hide). */
const ZONE_VISIBLE_EPSILON = 0.01;
/** Phase 12: how much a bloom is allowed to bleed past the nearest canvas
 *  edge. Without this, a zone authored at y=87% paints a hard semicircle on
 *  the bottom of the canvas card; with it, the bloom organically fades just
 *  past the edge before the canvas clips it. Calibrated to the existing
 *  140 px max radius — about 25 % overshoot on the largest zone. */
const EDGE_BLEED = 32;

/* ─────────────────────────────────────────────────────────────────────── */

export function HeatmapLayer({
  zones,
  currentTime = 0,
  isDragging = false,
  fixedIssues,
  layer = "friction",
  minRadius = 80,
  maxRadius = 140,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Ref-mirrored props so the rAF loop sees the latest without re-binding.
  const currentTimeRef = useRef(currentTime);
  const isDraggingRef = useRef(isDragging);
  const fixedIssuesRef = useRef<string[]>(fixedIssues ?? []);
  const layerRef = useRef<HeatmapLayerId>(layer);
  /** Layer in effect at the start of the current cross-fade. When the prop
   *  changes mid-fade we capture the current blend as the new "from" so the
   *  transition restarts smoothly without snapping. */
  const prevLayerRef = useRef<HeatmapLayerId>(layer);
  /** Performance.now() when the current layer transition started. null = no
   *  active transition (prev === current). */
  const layerChangeMsRef = useRef<number | null>(null);
  currentTimeRef.current = currentTime;
  isDraggingRef.current = isDragging;
  fixedIssuesRef.current = fixedIssues ?? [];

  // Detect layer changes between renders. We want the rAF loop to drive the
  // cross-fade by wall clock, not by per-frame interpolation, so we just
  // mark the timestamp + capture the previous layer.
  useEffect(() => {
    if (layerRef.current !== layer) {
      prevLayerRef.current = layerRef.current;
      layerRef.current = layer;
      layerChangeMsRef.current = performance.now();
    }
  }, [layer]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = containerRef.current;
    if (!canvas || !host) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Pre-build all four LUTs. Cheap (256 × 4 entries) and means the rAF
    // loop just blends two precomputed arrays during transitions.
    const luts: Record<HeatmapLayerId, RGB[]> = {
      friction:   buildLayerLut("friction"),
      rageClicks: buildLayerLut("rageClicks"),
      deadClicks: buildLayerLut("deadClicks"),
      attention:  buildLayerLut("attention"),
    };

    /* Pre-compute per-zone constants. */
    const userMin = Math.min(...zones.map((z) => z.affectedUsers));
    const userMax = Math.max(...zones.map((z) => z.affectedUsers));
    const prepared = zones.map((z) => {
      // peakDayOffset 0 = 6-days-ago day → centered at noon ⇒ 156 h ago
      // peakDayOffset 6 = today           → centered at noon ⇒ 12  h ago
      const peakHoursAgo = peakDayToHoursAgo(z.peakDayOffset);
      return {
        ...z,
        baseIntensity: severityIntensity(z.severity),
        baseRadius: remap(z.affectedUsers, userMin, userMax, minRadius, maxRadius),
        phase: phaseFromId(z.id),
        peakHoursAgo,
        layerIntensities: z.layerIntensities,
      };
    });

    // Displayed intensity per zone (eased toward the time-morph target).
    const displayed = prepared.map((z) => {
      const diff = currentTimeRef.current - z.peakHoursAgo;
      const g = Math.exp(-(diff * diff) / (2 * SIGMA_HOURS * SIGMA_HOURS));
      return Math.min(INTENSITY_CEIL, Math.max(INTENSITY_FLOOR, z.baseIntensity * g));
    });

    // Per-zone fix factor (1.0 normal, FIX_COOL_FACTOR cooled). Initialized
    // from the current `fixedIssues` so a mounted-already-fixed zone doesn't
    // animate from hot to cool on first paint.
    const fixFactor = prepared.map((z) =>
      fixedIssuesRef.current.includes(z.id) ? FIX_COOL_FACTOR : 1.0,
    );

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /** Compute the current cross-fade blend factor (0 = previous layer
     *  fully visible, 1 = current layer fully visible). When no transition
     *  is in flight, returns 1. */
    const layerBlend = (now: number): number => {
      const start = layerChangeMsRef.current;
      if (start === null) return 1;
      if (reduced) {
        // Snap on reduced motion — no cross-fade.
        layerChangeMsRef.current = null;
        return 1;
      }
      const t = (now - start) / LAYER_BLEND_MS;
      if (t >= 1) {
        layerChangeMsRef.current = null;
        return 1;
      }
      return Math.max(0, t);
    };

    /** Sample the active LUT at a given heat (0-1) — interpolates between
     *  prev and current palettes during a cross-fade. */
    const sampleLut = (heat: number, blend: number): RGB => {
      const idx = Math.max(0, Math.min(255, Math.round(heat * 255)));
      const cur = luts[layerRef.current][idx];
      if (blend >= 1) return cur;
      const prev = luts[prevLayerRef.current][idx];
      return [
        prev[0] + (cur[0] - prev[0]) * blend,
        prev[1] + (cur[1] - prev[1]) * blend,
        prev[2] + (cur[2] - prev[2]) * blend,
      ];
    };

    /** Per-zone layer multiplier — also cross-fades during a transition. */
    const layerMult = (z: typeof prepared[number], blend: number): number => {
      const cur = z.layerIntensities[layerRef.current];
      if (blend >= 1) return cur;
      const prev = z.layerIntensities[prevLayerRef.current];
      return prev + (cur - prev) * blend;
    };

    /* Resize handling: track the container's CSS-pixel size and DPR. */
    let cssW = 0;
    let cssH = 0;
    const dpr = window.devicePixelRatio || 1;

    const resize = () => {
      const r = host.getBoundingClientRect();
      cssW = Math.max(1, Math.round(r.width));
      cssH = Math.max(1, Math.round(r.height));
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    /* Draw a single zone with a multi-stop radial gradient. */
    const PEAK_ALPHA = 0.78;
    const STOPS = 12;

    const drawZone = (
      cx: number,
      cy: number,
      r: number,
      intensity: number,
      heartbeatOpacity: number,
      blend: number,
    ) => {
      if (r <= 0) return;
      if (intensity < ZONE_VISIBLE_EPSILON) return;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      for (let k = 0; k <= STOPS; k++) {
        const rNorm = k / STOPS;
        const heat = (1 - rNorm) * intensity;
        const [R, G, B] = sampleLut(heat, blend);
        const a = heat * PEAK_ALPHA * heartbeatOpacity;
        grad.addColorStop(
          rNorm,
          `rgba(${Math.round(R)},${Math.round(G)},${Math.round(B)},${a.toFixed(3)})`,
        );
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    };

    /** Compute the gaussian-filtered intensity target for a zone at hoursAgo. */
    const targetIntensity = (z: typeof prepared[number], hoursAgo: number) => {
      const diff = hoursAgo - z.peakHoursAgo;
      const g = Math.exp(-(diff * diff) / (2 * SIGMA_HOURS * SIGMA_HOURS));
      return Math.min(INTENSITY_CEIL, Math.max(INTENSITY_FLOOR, z.baseIntensity * g));
    };

    const render = (tSec: number, dt: number, nowMs: number) => {
      ctx.clearRect(0, 0, cssW, cssH); // transparent — required for multiply blend
      const t = currentTimeRef.current;
      const dragging = isDraggingRef.current;
      const fixed = fixedIssuesRef.current;
      const lerpK = dt > 0 ? 1 - Math.exp(-dt / EASE_TAU_S) : 1;
      const fixLerpK = dt > 0 ? 1 - Math.exp(-dt / FIX_TAU_S) : 1;
      const blend = layerBlend(nowMs);

      for (let i = 0; i < prepared.length; i++) {
        const z = prepared[i];
        const target = targetIntensity(z, t);

        if (dragging) {
          // Render directly during active drag — no ease lag.
          displayed[i] = target;
        } else {
          displayed[i] += (target - displayed[i]) * lerpK;
        }

        // Cooling lerp — tied to the wireframe morph's 720 ms feel.
        const fixTarget = fixed.includes(z.id) ? FIX_COOL_FACTOR : 1.0;
        fixFactor[i] += (fixTarget - fixFactor[i]) * fixLerpK;

        const cx = (z.position.x / 100) * cssW;
        const cy = (z.position.y / 100) * cssH;
        // Heartbeat: 2.4 s loop, scale 1.00–1.03, opacity 0.92–1.00
        const omega = (tSec / 2.4 + z.phase) * Math.PI * 2;
        const sine = Math.sin(omega);
        const scale = 1.015 + 0.015 * sine;
        const opacity = 0.96 + 0.04 * sine;
        const layerFactor = layerMult(z, blend);
        const finalIntensity = displayed[i] * fixFactor[i] * layerFactor;
        // Phase 12: cap the bloom radius by distance to the nearest canvas
        // edge so a zone authored at e.g. y=87% doesn't bloom past the
        // canvas card boundary. We allow a small overshoot (EDGE_BLEED)
        // so the bloom still feels organic at the edge instead of sharply
        // truncating, then clamp to the original baseRadius for zones
        // safely interior.
        const distToEdge = Math.max(
          16,
          Math.min(cx, cssW - cx, cy, cssH - cy),
        );
        const edgeCap = distToEdge + EDGE_BLEED;
        const cappedRadius = Math.min(z.baseRadius * scale, edgeCap);
        drawZone(cx, cy, cappedRadius, finalIntensity, opacity, blend);
      }
    };

    let raf = 0;
    let start = 0;
    let lastFrameMs = 0;
    const loop = (ts: number) => {
      if (!start) start = ts;
      const dt = lastFrameMs ? (ts - lastFrameMs) / 1000 : 1 / 60;
      lastFrameMs = ts;
      render((ts - start) / 1000, dt, ts);
      raf = requestAnimationFrame(loop);
    };

    const ro = new ResizeObserver(() => {
      resize();
      // redraw immediately so a static frame is visible before the next rAF tick
      if (reduced) render(0, 0, performance.now());
    });
    ro.observe(host);

    resize();
    if (reduced) {
      // With reduced motion: time-morph + fix-state + layer changes all snap.
      // The loop only re-renders when one of those refs has changed since the
      // last frame, so we're not burning rAF on a static canvas.
      render(0, 0, performance.now());
      let lastT = currentTimeRef.current;
      let lastFixed = fixedIssuesRef.current.join("|");
      let lastLayer = layerRef.current;
      const tick = () => {
        const fixedKey = fixedIssuesRef.current.join("|");
        const tChanged = currentTimeRef.current !== lastT;
        const fChanged = fixedKey !== lastFixed;
        const lChanged = layerRef.current !== lastLayer;
        if (tChanged || fChanged || lChanged) {
          if (tChanged) {
            lastT = currentTimeRef.current;
            for (let i = 0; i < prepared.length; i++) {
              displayed[i] = targetIntensity(prepared[i], lastT);
            }
          }
          if (fChanged) {
            lastFixed = fixedKey;
            for (let i = 0; i < prepared.length; i++) {
              fixFactor[i] = fixedIssuesRef.current.includes(prepared[i].id)
                ? FIX_COOL_FACTOR
                : 1.0;
            }
          }
          if (lChanged) {
            lastLayer = layerRef.current;
            // layerBlend() will see reduced && snap to 1, no fade — but we
            // must clear layerChangeMsRef so prevLayer stops contributing.
            layerChangeMsRef.current = null;
            prevLayerRef.current = layerRef.current;
          }
          render(0, 0, performance.now());
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    } else {
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [zones, minRadius, maxRadius]);

  return (
    <div
      ref={containerRef}
      aria-hidden
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          mixBlendMode: "multiply",
        }}
      />
    </div>
  );
}
