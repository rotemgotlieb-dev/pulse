"use client";

/**
 * AIChase — the cursor-fly choreography that follows a chip click.
 *
 * Phase 10 pacing: the previous 720 ms flight read frenetic in live use;
 * extended to 1100 ms so the deceleration in the last 30 % of the curve
 * (cubic-bezier(0.32, 0.72, 0, 1)) becomes visible and the dot lands
 * deliberately rather than flicking. Pulse bumps from 280 → 360 ms for
 * weight; dissolve stays at 140 ms (the dot is vanishing, not transitioning).
 *
 * Choreography (ms timeline):
 *   0     240  340   460   640   1740  1880   2240  2300   2440
 *   ├ in ─┤    ├ lin ┤     ├ fly ─┤     ├ pulse ┤    ├ out ─┤
 *        ↑hold       ↑idle (scrubber settle)
 *        100ms       180ms
 *
 * Total sequence: ~2.4 s (was ~2.0 s). Reads deliberate.
 *
 *   - In:        scale 0.6 → 1.0, opacity 0 → 1, 240 ms (was a pop, now a swell)
 *   - Hold:      100 ms after the dot reaches scale 1.0, label still hidden
 *   - Label-in:  opacity 0 → 1, 120 ms
 *   - Fly:       1100 ms upward-arcing quadratic; label trails dot with a spring
 *                (stiffness 180, damping 22)
 *   - Label-out: opacity → 0 over 140 ms ("label gone")
 *   - Pulse:     scale 1.0 → 1.4 → 1.0 over 360 ms ("dot pulses")
 *   - 60 ms gap before dissolve so the pulse beat is felt
 *   - Dissolve:  scale 1.0 → 0.6 + opacity → 0, 140 ms
 *
 * Reduced-motion: skip the entire animation; fire `onComplete` after a short
 * delay so the parent opens the card with its own native fade.
 */

import { useEffect, useRef } from "react";
import { cubicBezierEase } from "@/lib/utils";

const FADE_IN_MS = 240;
const HOLD_MS = 100;
const LABEL_IN_MS = 120;
const PRE_FLY_END_MS = 640; // 240 + 100 + 120 + 180 = covers scrubber settle
const FLY_DURATION_MS = 1100;
const LABEL_OUT_MS = 140;
const PULSE_MS = 360;
const PRE_DISSOLVE_GAP_MS = 60;
const DISSOLVE_MS = 140;

const T_LABEL_IN_START = FADE_IN_MS + HOLD_MS;            // 340
const T_LABEL_IN_END = T_LABEL_IN_START + LABEL_IN_MS;    // 460
const T_FLY_START = PRE_FLY_END_MS;                       // 640
const T_FLY_END = T_FLY_START + FLY_DURATION_MS;          // 1360
const T_LABEL_OUT_END = T_FLY_END + LABEL_OUT_MS;         // 1500
const T_PULSE_END = T_LABEL_OUT_END + PULSE_MS;           // 1780
const T_DISSOLVE_START = T_PULSE_END + PRE_DISSOLVE_GAP_MS; // 1840
const T_DISSOLVE_END = T_DISSOLVE_START + DISSOLVE_MS;    // 1980

const EASE = cubicBezierEase(0.32, 0.72, 0, 1);

// Framer-Motion-style spring for the trailing label position.
const SPRING_STIFFNESS = 180;
const SPRING_DAMPING = 22;

type Props = {
  /** Source rect — where the dot fades in (the clicked chip). */
  fromRect: DOMRect;
  /** Target rect — where the dot lands (the hot zone center). */
  toRect: DOMRect;
  /** Skip the fly entirely; just notify completion so the card can open. */
  reducedMotion?: boolean;
  /** Called after the dissolve frame; parent opens the diagnosis card. */
  onComplete: () => void;
};

export function AIChase({ fromRect, toRect, reducedMotion = false, onComplete }: Props) {
  const dotRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    completedRef.current = false;

    if (reducedMotion) {
      const timer = window.setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete();
        }
      }, 200);
      return () => window.clearTimeout(timer);
    }

    // Compute the chip's center programmatically — never use the chip edge.
    const fromX = fromRect.left + fromRect.width / 2;
    const fromY = fromRect.top + fromRect.height / 2;
    const toX = toRect.left + toRect.width / 2;
    const toY = toRect.top + toRect.height / 2;
    // Control point sits above the higher of the two endpoints — gives the
    // path a sense of trajectory rather than a flat sweep.
    const midX = (fromX + toX) / 2;
    const midY = Math.min(fromY, toY) - 90;

    const setDot = (x: number, y: number, scale: number, opacity: number) => {
      const el = dotRef.current;
      if (!el) return;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.transform = `translate(-50%, -50%) scale(${scale})`;
      el.style.opacity = String(opacity);
    };
    const setLabel = (x: number, y: number, opacity: number) => {
      const el = labelRef.current;
      if (!el) return;
      el.style.left = `${x + 20}px`; // 16 px gap + ~4 px past dot edge
      el.style.top = `${y}px`;
      el.style.transform = "translateY(-50%)";
      el.style.opacity = String(opacity);
    };

    // Spring state for the trailing label position. Initialized to chip
    // center so the first label-visible frame has zero overshoot.
    let labelX = fromX;
    let labelY = fromY;
    let labelVX = 0;
    let labelVY = 0;

    let raf = 0;
    const start = performance.now();
    let lastTs = start;

    const tick = (now: number) => {
      const t = now - start;
      const dt = Math.min(0.05, (now - lastTs) / 1000); // clamp huge gaps
      lastTs = now;

      let dotX = fromX;
      let dotY = fromY;
      let dotScale = 1;
      let dotOpacity = 0;
      let labelOpacity = 0;
      let labelTargetX = fromX;
      let labelTargetY = fromY;

      if (t < FADE_IN_MS) {
        // Phase A: fade in at the chip — scale 0.6 → 1.0, opacity 0 → 1
        const a = EASE(t / FADE_IN_MS);
        dotOpacity = a;
        dotScale = 0.6 + 0.4 * a;
      } else if (t < T_LABEL_IN_START) {
        // Phase B: hold at scale 1.0; label still hidden
        dotOpacity = 1;
        dotScale = 1;
      } else if (t < T_LABEL_IN_END) {
        // Phase C: label fades in
        dotOpacity = 1;
        dotScale = 1;
        labelOpacity = (t - T_LABEL_IN_START) / LABEL_IN_MS;
      } else if (t < T_FLY_START) {
        // Phase D: idle — dot + label both visible while scrubber settles
        dotOpacity = 1;
        dotScale = 1;
        labelOpacity = 1;
      } else if (t < T_FLY_END) {
        // Phase E: fly — quadratic bezier, label springs after the dot
        const linT = (t - T_FLY_START) / FLY_DURATION_MS;
        const easedT = EASE(linT);
        const u = 1 - easedT;
        dotX = u * u * fromX + 2 * u * easedT * midX + easedT * easedT * toX;
        dotY = u * u * fromY + 2 * u * easedT * midY + easedT * easedT * toY;
        dotScale = 1;
        dotOpacity = 1;
        labelOpacity = 1;
        labelTargetX = dotX;
        labelTargetY = dotY;
      } else if (t < T_LABEL_OUT_END) {
        // Phase F: label fades out at the destination ("label gone")
        dotX = toX;
        dotY = toY;
        dotScale = 1;
        dotOpacity = 1;
        labelOpacity = 1 - (t - T_FLY_END) / LABEL_OUT_MS;
        labelTargetX = dotX;
        labelTargetY = dotY;
      } else if (t < T_PULSE_END) {
        // Phase G: dot pulses 1.0 → 1.4 → 1.0 (label gone, beat felt alone)
        dotX = toX;
        dotY = toY;
        const m = (t - T_LABEL_OUT_END) / PULSE_MS;
        const triangle = m < 0.5 ? m * 2 : (1 - m) * 2;
        dotScale = 1 + triangle * 0.4;
        dotOpacity = 1;
      } else if (t < T_DISSOLVE_START) {
        // Phase H: 60 ms breath — dot at rest before dissolve
        dotX = toX;
        dotY = toY;
        dotScale = 1;
        dotOpacity = 1;
      } else if (t < T_DISSOLVE_END) {
        // Phase I: dot dissolves
        dotX = toX;
        dotY = toY;
        const d = (t - T_DISSOLVE_START) / DISSOLVE_MS;
        dotScale = 1 - d * 0.4;
        dotOpacity = 1 - d;
      } else {
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete();
        }
        return;
      }

      // Spring-integrate the label toward its target. During flight this
      // gives the label a soft trailing feel; in non-flight phases the
      // target equals the dot position so the spring quickly settles.
      const ax = SPRING_STIFFNESS * (labelTargetX - labelX) - SPRING_DAMPING * labelVX;
      const ay = SPRING_STIFFNESS * (labelTargetY - labelY) - SPRING_DAMPING * labelVY;
      labelVX += ax * dt;
      labelVY += ay * dt;
      labelX += labelVX * dt;
      labelY += labelVY * dt;

      setDot(dotX, dotY, dotScale, dotOpacity);
      setLabel(labelX, labelY, labelOpacity);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [fromRect, toRect, reducedMotion, onComplete]);

  return (
    <>
      <div
        ref={dotRef}
        aria-hidden
        style={{
          position: "fixed",
          left: 0,
          top: 0,
          width: 10,
          height: 10,
          borderRadius: 999,
          background: "var(--accent)",
          boxShadow: "0 0 0 4px rgba(240,120,86,0.18), 0 0 16px 4px rgba(240,120,86,0.30)",
          opacity: 0,
          pointerEvents: "none",
          zIndex: 70,
          willChange: "transform, opacity, left, top",
        }}
      />
      <div
        ref={labelRef}
        aria-hidden
        style={{
          position: "fixed",
          left: 0,
          top: 0,
          padding: "4px 10px",
          background: "var(--cream)",
          borderRadius: 999,
          boxShadow: "var(--shadow-float)",
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 13,
          color: "var(--graphite)",
          whiteSpace: "nowrap",
          opacity: 0,
          pointerEvents: "none",
          zIndex: 70,
          willChange: "opacity, left, top",
        }}
      >
        Pulse is looking…
      </div>
    </>
  );
}
