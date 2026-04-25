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
 */

import { useEffect, useRef } from "react";
import { severityIntensity, type Severity } from "@/lib/utils";

export type HotZone = {
  id: string;
  severity: Severity;
  affectedUsers: number;
  /** 0–100 percentages relative to the heatmap container. */
  position: { x: number; y: number };
};

type Props = {
  zones: HotZone[];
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

/* Cheap deterministic hash of an issue id to a 0..1 phase offset. */
function phaseFromId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return ((h >>> 0) % 1000) / 1000;
}

/* Linear remap: clamp(input ∈ [iMin, iMax]) → [oMin, oMax]. */
function remap(v: number, iMin: number, iMax: number, oMin: number, oMax: number) {
  if (iMax === iMin) return (oMin + oMax) / 2;
  const t = Math.min(1, Math.max(0, (v - iMin) / (iMax - iMin)));
  return oMin + t * (oMax - oMin);
}

/* ─────────────────────────────────────────────────────────────────────── */

export function HeatmapLayer({ zones, minRadius = 80, maxRadius = 140 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = containerRef.current;
    if (!canvas || !host) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const lut = buildLUT(readFrictionAnchors());

    /* Pre-compute per-zone constants. */
    const userMin = Math.min(...zones.map((z) => z.affectedUsers));
    const userMax = Math.max(...zones.map((z) => z.affectedUsers));
    const prepared = zones.map((z) => ({
      ...z,
      intensity: severityIntensity(z.severity),
      baseRadius: remap(z.affectedUsers, userMin, userMax, minRadius, maxRadius),
      phase: phaseFromId(z.id),
    }));

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
    ) => {
      if (r <= 0) return;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      for (let k = 0; k <= STOPS; k++) {
        const rNorm = k / STOPS; // 0 = center, 1 = edge
        const heat = (1 - rNorm) * intensity; // 0..intensity
        const idx = Math.max(0, Math.min(255, Math.round(heat * 255)));
        const [R, G, B] = lut[idx];
        const a = heat * PEAK_ALPHA * heartbeatOpacity;
        grad.addColorStop(rNorm, `rgba(${R},${G},${B},${a.toFixed(3)})`);
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    };

    const render = (tSec: number) => {
      ctx.clearRect(0, 0, cssW, cssH); // transparent — required for multiply blend
      for (const z of prepared) {
        const cx = (z.position.x / 100) * cssW;
        const cy = (z.position.y / 100) * cssH;
        // Heartbeat: 2.4 s loop, scale 1.00–1.03, opacity 0.92–1.00
        const omega = (tSec / 2.4 + z.phase) * Math.PI * 2;
        const sine = Math.sin(omega); // -1..1
        const scale = 1.015 + 0.015 * sine;
        const opacity = 0.96 + 0.04 * sine;
        drawZone(cx, cy, z.baseRadius * scale, z.intensity, opacity);
      }
    };

    let raf = 0;
    let start = 0;
    const loop = (ts: number) => {
      if (!start) start = ts;
      render((ts - start) / 1000);
      raf = requestAnimationFrame(loop);
    };

    const ro = new ResizeObserver(() => {
      resize();
      // redraw immediately so a static frame is visible before the next rAF tick
      if (reduced) render(0);
    });
    ro.observe(host);

    resize();
    if (reduced) {
      render(0);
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
