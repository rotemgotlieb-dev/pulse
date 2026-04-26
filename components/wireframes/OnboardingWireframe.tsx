"use client";

/**
 * OnboardingWireframe — centered 480px multi-step form skeleton.
 *
 * Recognizable as onboarding within a second: 4 progress dots up top with the
 * second filled, a heading bar, two stacked inputs, a row of toggles, and
 * Back / Continue buttons at the bottom. The hot zones land on the inputs
 * (ISS-005 — validation), the progress stepper (ISS-012), and the Continue
 * button (ISS-001 — disabled-state friction).
 *
 * Phase 9: morphs for ISS-001 (contrast fix). When `"ISS-001"` is in
 * `fixedIssues`, the Continue button transitions from a low-contrast disabled-
 * looking pill (warm-gray-50 bg, slate label at 50%) to a high-contrast solid
 * (--ink bg, --paper label, semibold weight). An inline `--sev-critical`
 * error message fades in below the form. All transitions use the shared
 * MORPH_TRANSITION (720 ms, ease [0.32, 0.72, 0, 1]).
 */

import { motion, useReducedMotion, type Transition } from "motion/react";
import {
  WireframeBar,
  WireframeButton,
  WireframeInput,
  WireframeToggle,
} from "./wireframePrimitives";

const MORPH_TRANSITION: Transition = {
  duration: 0.72,
  ease: [0.32, 0.72, 0, 1],
};

export function OnboardingWireframe({
  fixedIssues = [],
}: {
  fixedIssues?: string[];
}) {
  const reducedMotion = useReducedMotion();
  const transition: Transition = reducedMotion ? { duration: 0 } : MORPH_TRANSITION;
  const isFixed = fixedIssues.includes("ISS-001");

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "grid",
        placeItems: "center",
      }}
    >
      <div
        style={{
          width: "min(480px, 80%)",
          display: "flex",
          flexDirection: "column",
          gap: 24,
        }}
      >
        {/* Progress dots */}
        <div
          style={{
            display: "flex",
            gap: 10,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          {[0, 1, 2, 3].map((i) => {
            const active = i === 1;
            return (
              <span
                key={i}
                style={{
                  width: active ? 10 : 8,
                  height: active ? 10 : 8,
                  borderRadius: 999,
                  background: active ? "var(--accent)" : "var(--warm-gray-100)",
                  boxShadow: active
                    ? "0 0 0 1px var(--accent), 0 0 0 4px rgba(240,120,86,0.12)"
                    : undefined,
                }}
              />
            );
          })}
        </div>

        {/* Title + subtitle */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: "center" }}>
          <WireframeBar width="60%" height={20} opacity={0.55} />
          <WireframeBar width="40%" height={10} opacity={0.35} />
        </div>

        {/* Inputs */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <WireframeInput />
          <WireframeInput />
        </div>

        {/* Toggle row */}
        <div
          style={{
            display: "flex",
            gap: 28,
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {[true, false, true].map((on, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                flex: 1,
              }}
            >
              <WireframeToggle on={on} />
              <WireframeBar width="60%" height={6} opacity={0.4} />
            </div>
          ))}
        </div>

        {/* Buttons */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 8,
          }}
        >
          <WireframeButton variant="secondary" width={84} />
          <ContinueButton isFixed={isFixed} transition={transition} />
        </div>

        {/* Inline error message — fades in below the form on fix */}
        <motion.div
          aria-hidden
          initial={{ opacity: isFixed ? 1 : 0, y: isFixed ? 0 : 4 }}
          animate={{ opacity: isFixed ? 1 : 0, y: isFixed ? 0 : 4 }}
          transition={transition}
          style={{
            marginTop: -12,
            textAlign: "right",
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 12,
            lineHeight: 1.4,
            color: "var(--sev-critical)",
            pointerEvents: "none",
            minHeight: 16,
          }}
        >
          Email and password required to continue.
        </motion.div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

/**
 * The button morphs by cross-fading TWO stacked layers (broken / fixed) inside
 * a fixed-size pill. We do this rather than animating CSS variables so the
 * label can swap weight + color in one composite step, and so the bg/border
 * transition crisply with the label transition together.
 */
function ContinueButton({
  isFixed,
  transition,
}: {
  isFixed: boolean;
  transition: Transition;
}) {
  const W = 140;
  const H = 32;
  return (
    <div
      aria-hidden
      style={{
        position: "relative",
        width: W,
        height: H,
      }}
    >
      {/* Broken layer — disabled-looking pill */}
      <motion.div
        initial={{ opacity: isFixed ? 0 : 1 }}
        animate={{ opacity: isFixed ? 0 : 1 }}
        transition={transition}
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 999,
          background: "var(--warm-gray-50)",
          border: "1px solid var(--warm-gray-100)",
          display: "grid",
          placeItems: "center",
        }}
      >
        <span
          style={{
            display: "inline-block",
            width: W * 0.42,
            height: 6,
            background: "var(--slate)",
            opacity: 0.5,
            borderRadius: 3,
          }}
        />
      </motion.div>

      {/* Fixed layer — high-contrast solid */}
      <motion.div
        initial={{ opacity: isFixed ? 1 : 0 }}
        animate={{ opacity: isFixed ? 1 : 0 }}
        transition={transition}
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 999,
          background: "var(--ink)",
          border: "1px solid var(--ink)",
          display: "grid",
          placeItems: "center",
        }}
      >
        {/* Wider, fuller bar to read as semibold weight + full opacity */}
        <span
          style={{
            display: "inline-block",
            width: W * 0.52,
            height: 8,
            background: "var(--paper)",
            opacity: 1,
            borderRadius: 4,
          }}
        />
      </motion.div>
    </div>
  );
}
