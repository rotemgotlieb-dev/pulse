"use client";

/**
 * OnboardingWireframe — centered 480px multi-step form skeleton.
 *
 * Phase 10: real content. Step labels under the progress dots ("Account",
 * "Workspace", "Team", "Confirm"); a real form heading ("Tell us about
 * your workspace") with subtitle; labeled inputs ("Workspace name" /
 * "Team size") with placeholder copy; 3 labeled toggles ("Sync with
 * Figma", "Connect Slack notifications", "Enable AI suggestions"); a
 * Continue button at the bottom.
 *
 * Phase 9 morph (preserved): when ISS-001 is in `fixedIssues`, the Continue
 * button transitions from a low-contrast disabled-looking pill (warm-gray
 * bg, slate label) to a high-contrast solid (--ink bg, --paper label,
 * semibold weight + → arrow). An inline `--sev-critical` error message
 * fades in below the form. All transitions use the shared MORPH_TRANSITION
 * (720 ms, ease [0.32, 0.72, 0, 1]).
 *
 * Hot zones (data/issues.json):
 *   ISS-001  (50, 85)  SubmitButton
 *   ISS-005  (50, 68)  OnboardingForm — input area
 *   ISS-012  (50, 14)  ProgressStepper
 */

import { motion, useReducedMotion, type Transition } from "motion/react";
import { ChevronDown } from "lucide-react";

const MORPH_TRANSITION: Transition = {
  duration: 0.72,
  ease: [0.32, 0.72, 0, 1],
};

const STEP_LABELS = ["Account", "Workspace", "Team", "Confirm"] as const;
const ACTIVE_STEP = 1;

const TOGGLES = [
  { label: "Sync with Figma", on: true },
  { label: "Connect Slack notifications", on: false },
  { label: "Enable AI suggestions", on: true },
] as const;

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
          gap: 22,
        }}
      >
        {/* Progress dots + labels */}
        <ProgressSteps />

        {/* Title + subtitle */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 6,
            alignItems: "center",
            textAlign: "center",
          }}
        >
          <h2
            style={{
              fontFamily: "var(--font-geist), sans-serif",
              fontWeight: 600,
              fontSize: 24,
              lineHeight: 1.2,
              color: "var(--ink)",
              margin: 0,
              letterSpacing: "-0.01em",
            }}
          >
            Tell us about your workspace
          </h2>
          <p
            style={{
              fontFamily: "var(--font-geist), sans-serif",
              fontSize: 14,
              color: "var(--graphite)",
              margin: 0,
              lineHeight: 1.4,
            }}
          >
            We&apos;ll customize Pulse based on your team&apos;s needs.
          </p>
        </div>

        {/* Inputs */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <FormField label="Workspace name">
            <Input placeholder="Acme Inc." />
          </FormField>
          <FormField label="Team size">
            <Input placeholder="1–10" hasChevron />
          </FormField>
        </div>

        {/* Toggles */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {TOGGLES.map((t) => (
            <ToggleRow key={t.label} label={t.label} on={t.on} />
          ))}
        </div>

        {/* Buttons */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 4,
          }}
        >
          <SecondaryButton label="Back" />
          <ContinueButton isFixed={isFixed} transition={transition} />
        </div>

        {/* Inline error message — only paints on fix. Real copy. */}
        <motion.div
          aria-hidden
          initial={{ opacity: isFixed ? 1 : 0, y: isFixed ? 0 : 4 }}
          animate={{ opacity: isFixed ? 1 : 0, y: isFixed ? 0 : 4 }}
          transition={transition}
          style={{
            marginTop: -10,
            textAlign: "right",
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 12,
            lineHeight: 1.4,
            color: "var(--sev-critical)",
            pointerEvents: "none",
            minHeight: 16,
          }}
        >
          Workspace name and team size are required.
        </motion.div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function ProgressSteps() {
  return (
    <div
      style={{
        display: "flex",
        gap: 24,
        alignItems: "flex-start",
        justifyContent: "center",
      }}
    >
      {STEP_LABELS.map((label, i) => {
        const active = i === ACTIVE_STEP;
        const completed = i < ACTIVE_STEP;
        return (
          <div
            key={label}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 6,
            }}
          >
            <span
              aria-hidden
              style={{
                width: active ? 10 : 8,
                height: active ? 10 : 8,
                borderRadius: 999,
                background: active
                  ? "var(--accent)"
                  : completed
                  ? "var(--ink)"
                  : "var(--warm-gray-100)",
                boxShadow: active
                  ? "0 0 0 1px var(--accent), 0 0 0 4px rgba(240,120,86,0.12)"
                  : undefined,
              }}
            />
            <span
              style={{
                fontFamily: "var(--font-mono), monospace",
                fontSize: 10,
                letterSpacing: "0.10em",
                textTransform: "uppercase",
                color: active ? "var(--ink)" : "var(--slate)",
              }}
            >
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function FormField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <span
        style={{
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 12,
          fontWeight: 500,
          color: "var(--graphite)",
          letterSpacing: "-0.005em",
        }}
      >
        {label}
      </span>
      {children}
    </div>
  );
}

function Input({
  placeholder,
  hasChevron,
}: {
  placeholder: string;
  hasChevron?: boolean;
}) {
  return (
    <div
      aria-hidden
      style={{
        position: "relative",
        height: 38,
        background: "var(--paper)",
        border: "1px solid var(--warm-gray-100)",
        borderRadius: 8,
        display: "flex",
        alignItems: "center",
        paddingLeft: 12,
        paddingRight: hasChevron ? 32 : 12,
      }}
    >
      <span
        style={{
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 13,
          color: "var(--slate)",
          opacity: 0.7,
        }}
      >
        {placeholder}
      </span>
      {hasChevron && (
        <ChevronDown
          size={14}
          strokeWidth={1.6}
          style={{
            position: "absolute",
            right: 12,
            top: "50%",
            transform: "translateY(-50%)",
            color: "var(--slate)",
          }}
          aria-hidden
        />
      )}
    </div>
  );
}

function ToggleRow({ label, on }: { label: string; on: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
      }}
    >
      <FormToggle on={on} />
      <span
        style={{
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 13,
          color: "var(--ink)",
        }}
      >
        {label}
      </span>
    </div>
  );
}

function FormToggle({ on }: { on: boolean }) {
  return (
    <div
      aria-hidden
      style={{
        width: 36,
        height: 20,
        borderRadius: 999,
        background: on ? "var(--ink)" : "var(--warm-gray-100)",
        border: "1px solid var(--warm-gray-100)",
        position: "relative",
        flexShrink: 0,
      }}
    >
      <span
        style={{
          position: "absolute",
          top: 1,
          left: on ? 17 : 1,
          width: 16,
          height: 16,
          borderRadius: 999,
          background: "var(--cream)",
          boxShadow: "0 1px 2px rgba(40,30,20,0.15)",
          transition: "left 200ms var(--ease-base)",
        }}
      />
    </div>
  );
}

function SecondaryButton({ label }: { label: string }) {
  return (
    <div
      aria-hidden
      style={{
        display: "inline-flex",
        alignItems: "center",
        height: 32,
        padding: "0 18px",
        borderRadius: 999,
        background: "var(--cream)",
        border: "1px solid var(--warm-gray-100)",
        fontFamily: "var(--font-geist), sans-serif",
        fontSize: 13,
        fontWeight: 500,
        color: "var(--graphite)",
        lineHeight: 1,
        letterSpacing: "-0.005em",
      }}
    >
      {label}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

/**
 * Continue button — cross-fades two stacked layers (broken / fixed) inside
 * a fixed-size pill. Fixed state ships the high-contrast solid (--ink bg
 * + --paper label + semibold weight + arrow); broken state ships the
 * disabled-looking pill that triggered the friction issue.
 */
function ContinueButton({
  isFixed,
  transition,
}: {
  isFixed: boolean;
  transition: Transition;
}) {
  const baseStyle: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    borderRadius: 999,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: "0 18px",
    fontFamily: "var(--font-geist), sans-serif",
    fontSize: 13,
    lineHeight: 1,
    letterSpacing: "-0.005em",
    whiteSpace: "nowrap",
  };
  return (
    <div
      aria-hidden
      style={{
        position: "relative",
        height: 32,
        minWidth: 140,
      }}
    >
      {/* Broken — disabled-looking pill */}
      <motion.div
        initial={{ opacity: isFixed ? 0 : 1 }}
        animate={{ opacity: isFixed ? 0 : 1 }}
        transition={transition}
        style={{
          ...baseStyle,
          background: "var(--warm-gray-50)",
          border: "1px solid var(--warm-gray-100)",
          color: "var(--slate)",
          fontWeight: 500,
          opacity: 0.5,
        }}
      >
        Continue →
      </motion.div>

      {/* Fixed — high-contrast solid */}
      <motion.div
        initial={{ opacity: isFixed ? 1 : 0 }}
        animate={{ opacity: isFixed ? 1 : 0 }}
        transition={transition}
        style={{
          ...baseStyle,
          background: "var(--ink)",
          border: "1px solid var(--ink)",
          color: "var(--paper)",
          fontWeight: 600,
        }}
      >
        Continue →
      </motion.div>
    </div>
  );
}
