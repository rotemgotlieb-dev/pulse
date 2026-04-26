"use client";

/**
 * SettingsWireframe — two-column settings page skeleton.
 *
 * Left rail (200 px): six nav rows; one carries an `--accent` left border to
 * indicate active selection. Right panel: section header + three form rows
 * (label + input/toggle), followed by a second section with two more rows.
 *
 * The friction zones live on the toggle row (ISS-010) and on an input row
 * (ISS-004 / ISS-016).
 *
 * Phase 9: morphs for ISS-010 (toggle label fix). When `"ISS-010"` is in
 * `fixedIssues`, every toggle on the page renders inner ON/OFF text (mono
 * 8 px uppercase, `--paper` for ON / `--graphite` for OFF) and active
 * toggles fire a single 2 px `--accent` outline-ring pulse on enter
 * (single pulse, not continuous). Shared MORPH_TRANSITION (720 ms,
 * ease [0.32, 0.72, 0, 1]).
 */

import { motion, useReducedMotion, type Transition } from "motion/react";
import { WireframeBar, WireframeInput } from "./wireframePrimitives";

const MORPH_TRANSITION: Transition = {
  duration: 0.72,
  ease: [0.32, 0.72, 0, 1],
};

const NAV_ITEMS = [
  { width: "70%", active: false },
  { width: "55%", active: false },
  { width: "62%", active: true }, // active row
  { width: "48%", active: false },
  { width: "66%", active: false },
  { width: "52%", active: false },
];

function FormRow({
  control = "input",
  toggleOn = false,
  isFixed = false,
  transition,
}: {
  control?: "input" | "toggle";
  toggleOn?: boolean;
  isFixed?: boolean;
  transition: Transition;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 24,
        paddingTop: 14,
        paddingBottom: 14,
        borderBottom: "1px solid var(--warm-gray-50)",
      }}
    >
      <div style={{ flexBasis: "40%", display: "flex", flexDirection: "column", gap: 6 }}>
        <WireframeBar width="70%" height={8} opacity={0.55} />
        <WireframeBar width="90%" height={6} opacity={0.3} />
      </div>
      <div style={{ flex: 1, display: "flex", justifyContent: "flex-end" }}>
        {control === "input" ? (
          <WireframeInput width="60%" />
        ) : (
          <LabeledToggle on={toggleOn} isFixed={isFixed} transition={transition} />
        )}
      </div>
    </div>
  );
}

export function SettingsWireframe({
  fixedIssues = [],
}: {
  fixedIssues?: string[];
}) {
  const reducedMotion = useReducedMotion();
  const transition: Transition = reducedMotion ? { duration: 0 } : MORPH_TRANSITION;
  const isFixed = fixedIssues.includes("ISS-010");

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        gap: 24,
      }}
    >
      {/* Left nav */}
      <aside
        style={{
          width: 180,
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          gap: 4,
          paddingTop: 24,
        }}
      >
        {NAV_ITEMS.map((item, i) => (
          <div
            key={i}
            style={{
              borderLeft: item.active ? "2px solid var(--accent)" : "2px solid transparent",
              paddingLeft: 12,
              paddingTop: 10,
              paddingBottom: 10,
              background: item.active ? "var(--cream)" : "transparent",
              borderTopRightRadius: 6,
              borderBottomRightRadius: 6,
            }}
          >
            <WireframeBar
              width={item.width}
              height={8}
              opacity={item.active ? 0.7 : 0.4}
            />
          </div>
        ))}
      </aside>

      {/* Right panel */}
      <section
        style={{
          flex: 1,
          background: "var(--cream)",
          border: "1px solid var(--warm-gray-100)",
          borderRadius: 14,
          padding: "28px 32px",
          display: "flex",
          flexDirection: "column",
          gap: 28,
          minWidth: 0,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <WireframeBar width="35%" height={12} opacity={0.6} />
          <FormRow control="input" transition={transition} />
          <FormRow control="toggle" toggleOn isFixed={isFixed} transition={transition} />
          <FormRow control="input" transition={transition} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <WireframeBar width="40%" height={12} opacity={0.6} />
          <FormRow
            control="toggle"
            toggleOn={false}
            isFixed={isFixed}
            transition={transition}
          />
          <FormRow control="input" transition={transition} />
        </div>
      </section>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

/**
 * Labeled toggle. Inner ON/OFF text fades in when fixed; active toggles
 * fire a single outline-ring pulse on enter (animate keyframes via
 * `animate` arrays with a `times` curve so it runs once and rests).
 */
function LabeledToggle({
  on,
  isFixed,
  transition,
}: {
  on: boolean;
  isFixed: boolean;
  transition: Transition;
}) {
  const W = 36;
  const H = 20;
  const KNOB = 16;
  const knobLeft = on ? W - KNOB - 2 : 1;
  const labelText = on ? "ON" : "OFF";
  const labelColor = on ? "var(--paper)" : "var(--graphite)";
  // ON labels sit on the LEFT side of the pill (where the bg is dark);
  // OFF labels sit on the RIGHT side (where bg is light) — opposite the
  // knob in each case so the text reads against the appropriate field.
  const labelLeft = on ? 4 : W - KNOB - 2;
  const labelWidth = KNOB;

  return (
    <div
      aria-hidden
      style={{
        width: W,
        height: H,
        borderRadius: 999,
        background: on ? "var(--ink)" : "var(--warm-gray-100)",
        border: "1px solid var(--warm-gray-100)",
        position: "relative",
        flexShrink: 0,
        transition: "background 200ms var(--ease-base)",
      }}
    >
      {/* Outline-ring pulse — fires once on the broken→fixed flip for active
          toggles only. Uses a keyframe sequence so it rests after one cycle. */}
      {on && (
        <motion.span
          aria-hidden
          // Key on isFixed so flipping back-and-forth re-mounts (re-fires) the pulse.
          key={`pulse-${isFixed}`}
          initial={{ opacity: 0, scale: 1 }}
          animate={
            isFixed
              ? { opacity: [0, 0.9, 0], scale: [1, 1.18, 1.18] }
              : { opacity: 0, scale: 1 }
          }
          transition={{
            duration: isFixed ? 0.9 : 0,
            ease: [0.32, 0.72, 0, 1],
            times: [0, 0.5, 1],
          }}
          style={{
            position: "absolute",
            inset: -3,
            borderRadius: 999,
            border: "2px solid var(--accent)",
            pointerEvents: "none",
          }}
        />
      )}

      {/* Inner ON/OFF label — fades in only on fix */}
      <motion.span
        initial={{ opacity: isFixed ? 1 : 0 }}
        animate={{ opacity: isFixed ? 1 : 0 }}
        transition={transition}
        style={{
          position: "absolute",
          left: labelLeft,
          top: 0,
          width: labelWidth,
          height: H - 2,
          display: "grid",
          placeItems: "center",
          fontFamily: "var(--font-mono), monospace",
          fontSize: 8,
          fontWeight: 600,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: labelColor,
          pointerEvents: "none",
        }}
      >
        {labelText}
      </motion.span>

      {/* Knob */}
      <span
        style={{
          position: "absolute",
          top: 1,
          left: knobLeft,
          width: KNOB,
          height: KNOB,
          borderRadius: 999,
          background: "var(--cream)",
          boxShadow: "0 1px 2px rgba(40,30,20,0.15)",
          transition: "left 200ms var(--ease-base)",
        }}
      />
    </div>
  );
}
