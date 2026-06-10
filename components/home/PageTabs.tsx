"use client";

/**
 * PageTabs — F2 refactor: every navigable label carries severity signal
 * (design-thinking standing rule 3). Each tab: 6px severity dot, label,
 * 10px mono count badge. Tabs arrive pre-sorted severity-desc from
 * getPagesSortedBySeverity (computed once on first paint; the order
 * does NOT re-sort at runtime — lock B6).
 *
 * Semantics: APG tabs pattern — role="tablist" with roving tabindex and
 * Left/Right arrow activation (matches the LayerToggle's homegrown
 * radiogroup, no shadcn dependency). The severity reaches assistive
 * tech as text in each tab's aria-label ("3 issues, worst severity
 * critical"), never as dot color alone (WCAG 1.4.1).
 *
 * The dot pulse on first paint (scale 1 → 1.4 → 1, 80ms stagger) plays
 * once per tab session via sessionStorage.pulse_tabs_pulsed and is
 * suppressed under prefers-reduced-motion.
 */

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import type { Page } from "@/lib/pages";
import type { PageSummary, Severity } from "@/lib/selectors";

const PULSED_KEY = "pulse_tabs_pulsed";

const SEVERITY_COLOR: Record<Severity, string> = {
  critical: "var(--sev-critical)",
  high: "var(--sev-high)",
  medium: "var(--sev-medium)",
  low: "var(--sev-low)",
};

type Props = {
  summaries: PageSummary[];
  active: Page;
  onChange: (next: Page) => void;
};

export function PageTabs({ summaries, active, onChange }: Props) {
  const reducedMotion = useReducedMotion();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const [shouldPulse, setShouldPulse] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;
    if (!sessionStorage.getItem(PULSED_KEY)) {
      setShouldPulse(true);
      sessionStorage.setItem(PULSED_KEY, "true");
    }
  }, [reducedMotion]);

  const stepFocus = (from: number, dir: 1 | -1) => {
    const next = (from + dir + summaries.length) % summaries.length;
    refs.current[next]?.focus();
    onChange(summaries[next].name);
  };

  return (
    <nav
      role="tablist"
      aria-label="Pages"
      data-tour="page-tabs"
      className="flex flex-wrap items-center gap-1.5"
    >
      {summaries.map((s, i) => {
        const isActive = s.name === active;
        const dotColor = s.maxSeverity
          ? SEVERITY_COLOR[s.maxSeverity]
          : "var(--warm-gray-100)";
        const severityText = s.maxSeverity
          ? `${s.count} issue${s.count === 1 ? "" : "s"}, worst severity ${s.maxSeverity}`
          : "no open issues";
        return (
          <button
            key={s.name}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-label={`${s.name}: ${severityText}`}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(s.name)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                e.preventDefault();
                stepFocus(i, 1);
              } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
                e.preventDefault();
                stepFocus(i, -1);
              }
            }}
            className="page-tab rounded-full"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              fontFamily: "var(--font-geist), sans-serif",
              fontSize: 14,
              fontWeight: 500,
              lineHeight: 1,
              padding: "9px 14px",
              border: 0,
              cursor: "pointer",
              background: isActive ? "var(--ink)" : "transparent",
              color: isActive ? "var(--paper)" : "var(--graphite)",
            }}
            onMouseEnter={(e) => {
              if (!isActive) e.currentTarget.style.background = "var(--cream)";
            }}
            onMouseLeave={(e) => {
              if (!isActive) e.currentTarget.style.background = "transparent";
            }}
          >
            <span
              aria-hidden
              style={{
                width: 6,
                height: 6,
                borderRadius: 999,
                background: dotColor,
                flexShrink: 0,
                animation: shouldPulse
                  ? `tab-dot-pulse 400ms var(--ease-base) ${i * 80}ms both`
                  : "none",
              }}
            />
            {s.name}
            <span
              aria-hidden
              style={{
                fontFamily: "var(--font-mono), monospace",
                fontSize: 10,
                opacity: 0.7,
              }}
            >
              {s.count}
            </span>
          </button>
        );
      })}
      <style jsx>{`
        :global(.page-tab:focus-visible) {
          outline: 2px solid var(--accent-stroke);
          outline-offset: 2px;
        }
        @keyframes tab-dot-pulse {
          0% { transform: scale(1); }
          50% { transform: scale(1.4); }
          100% { transform: scale(1); }
        }
      `}</style>
    </nav>
  );
}
