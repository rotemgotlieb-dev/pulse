"use client";

/**
 * AIChase — the cursor-fly choreography that follows a chip click. The dot
 * fades in at the chip, idles while the scrubber jumps + settles, traces
 * an upward-arcing quadratic bezier toward the target hot zone, marks the
 * spot with a soft pulse, then dissolves while the parent opens the card.
 *
 * Choreography (ms timeline; total ≈ 1.78 s before card-enter):
 *   0       180     400         640      1360    1640      1780
 *   ├ fade ┼ idle ─┼ scrubber ─┼ fly ───┼ mark ─┼ dissolve ┤
 *           ↑settled (parent's animator)
 *
 * Per resolution 1 of the Phase 4 spec sign-off:
 *   - Mark:     scale 1.0 → 1.4 → 1.0 over 280 ms (a settling pulse)
 *   - Dissolve: scale 1.0 → 0.6 over 140 ms      (continues from settled state)
 *
 * Reduced-motion: skip the entire animation; fire `onComplete` after a
 * short delay so the parent opens the card with its own native fade.
 */

import { useEffect, useRef } from "react";
import { cubicBezierEase } from "@/lib/utils";

const FADE_IN_MS = 180;
const PRE_FLY_END_MS = 640; // pause covers scrubber settle + 240 ms hold
const FLY_DURATION_MS = 720;
const MARK_DURATION_MS = 280;
const DISSOLVE_MS = 140;

const T_FLY_START = PRE_FLY_END_MS;
const T_FLY_END = T_FLY_START + FLY_DURATION_MS; // 1360
const T_MARK_END = T_FLY_END + MARK_DURATION_MS; // 1640
const T_DISSOLVE_END = T_MARK_END + DISSOLVE_MS; // 1780

const EASE = cubicBezierEase(0.32, 0.72, 0, 1);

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

    let raf = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const t = now - start;
      let x = fromX;
      let y = fromY;
      let scale = 1;
      let dotOpacity = 0;
      let labelOpacity = 0;

      if (t < FADE_IN_MS) {
        // Phase A: fade in at the chip
        const a = t / FADE_IN_MS;
        dotOpacity = a;
        labelOpacity = a;
      } else if (t < T_FLY_START) {
        // Phase B: idle at chip while scrubber jumps + settles
        dotOpacity = 1;
        labelOpacity = 1;
      } else if (t < T_FLY_END) {
        // Phase C: fly along the upward-arcing quadratic bezier
        const linT = (t - T_FLY_START) / FLY_DURATION_MS;
        const easedT = EASE(linT);
        const u = 1 - easedT;
        x = u * u * fromX + 2 * u * easedT * midX + easedT * easedT * toX;
        y = u * u * fromY + 2 * u * easedT * midY + easedT * easedT * toY;
        dotOpacity = 1;
        labelOpacity = 1;
      } else if (t < T_MARK_END) {
        // Phase D: mark — pulse 1.0 → 1.4 → 1.0; label fades out concurrently
        x = toX;
        y = toY;
        const m = (t - T_FLY_END) / MARK_DURATION_MS;
        const triangle = m < 0.5 ? m * 2 : (1 - m) * 2;
        scale = 1 + triangle * 0.4;
        dotOpacity = 1;
        labelOpacity = Math.max(0, 1 - m * 1.5);
      } else if (t < T_DISSOLVE_END) {
        // Phase E: dissolve — scale 1.0 → 0.6 + opacity 1 → 0
        x = toX;
        y = toY;
        const d = (t - T_MARK_END) / DISSOLVE_MS;
        scale = 1 - d * 0.4;
        dotOpacity = 1 - d;
        labelOpacity = 0;
      } else {
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete();
        }
        return;
      }

      setDot(x, y, scale, dotOpacity);
      setLabel(x, y, labelOpacity);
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
          fontFamily: "var(--font-serif), serif",
          fontStyle: "italic",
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
