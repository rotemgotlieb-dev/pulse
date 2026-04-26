"use client";

/**
 * /scan — the static-analyzer entry path.
 *
 * Phase 12 surface that argues Pulse can ship as a Figma-plugin-grade
 * product with a 60-second time-to-value: paste a URL or Figma file,
 * watch a 4-stage progress animation, land on a results summary that
 * routes back to the home canvas.
 *
 * Nothing here actually scans anything — it's a designed argument layer
 * for the case study video. The 4 stages cross-fade through the same
 * vertical real estate (240 ms each); the results panel slides in below
 * (320 ms). Clicking "View full report →" on the results routes to /.
 *
 * Layout:
 *   1. Page header (mono eyebrow + title + subtitle)
 *   2. Scan input — tabbed (URL / Figma file) + rotating placeholder + CTA
 *   3. Progress + results panel (only after CTA click)
 *   4. Three "What you got" cards
 *   5. Three "How it works" steps
 *   6. Footer
 */

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  Component as ComponentIcon,
  Shield,
  FileText,
  ArrowRight,
} from "lucide-react";
import { LeftRail } from "@/components/layout/LeftRail";
import { Toast } from "@/components/ui/Toast";

const PLACEHOLDERS = [
  "https://app.acmecorp.com/dashboard",
  "https://figma.com/file/abc123/Acme-Design-System",
  "https://staging.yoursite.com/onboarding",
] as const;

type Tab = "url" | "figma";

const STAGES = [
  {
    eyebrow: "STAGE 1 OF 4",
    title: "Analyzing interface structure...",
    counters: [
      "47 components detected",
      "89 components detected",
      "124 components detected",
    ],
  },
  {
    eyebrow: "STAGE 2 OF 4",
    title: "Cross-referencing with design system...",
    counters: [
      "Token compliance check…",
      "87% match",
      "91% match",
      "94% match",
    ],
  },
  {
    eyebrow: "STAGE 3 OF 4",
    title: "Running WCAG 2.1 AA audit...",
    counters: [
      "Contrast ratios checked",
      "Focus order verified",
      "Screen reader semantics validated",
    ],
  },
  {
    eyebrow: "STAGE 4 OF 4",
    title: "Generating diagnoses with Pulse AI...",
    counters: [
      "12 issues identified",
      "Ranking by severity",
      "Drafting fixes",
    ],
  },
];

const STAGE_MS = 1200;
const RESULTS_ENTER_MS = 320;

export default function ScanPage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen bg-paper text-ink flex"
          aria-hidden
        />
      }
    >
      <ScanContent />
    </Suspense>
  );
}

function ScanContent() {
  const [tab, setTab] = useState<Tab>("url");
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [stageIdx, setStageIdx] = useState<number | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const router = useRouter();

  // Rotate placeholder every 4 s while idle (no scan in flight).
  useEffect(() => {
    if (stageIdx !== null || showResults) return;
    const id = window.setInterval(
      () => setPlaceholderIdx((i) => (i + 1) % PLACEHOLDERS.length),
      4000,
    );
    return () => window.clearInterval(id);
  }, [stageIdx, showResults]);

  // Drive the 4-stage cross-fade. Each stage runs STAGE_MS, then we either
  // advance to the next or, after the last one, show the results panel.
  useEffect(() => {
    if (stageIdx === null) return;
    const t = window.setTimeout(() => {
      if (stageIdx < STAGES.length - 1) {
        setStageIdx(stageIdx + 1);
      } else {
        setStageIdx(null);
        setShowResults(true);
      }
    }, STAGE_MS);
    return () => window.clearTimeout(t);
  }, [stageIdx]);

  const onScan = () => {
    if (stageIdx !== null) return; // already running
    setShowResults(false);
    setStageIdx(0);
  };

  return (
    <div className="min-h-screen bg-paper text-ink flex">
      <LeftRail activeRoute="scan" />

      <main className="flex-1 min-w-0">
        <div
          className="mx-auto px-12 lg:px-16 py-10 xl:py-14"
          style={{ maxWidth: "var(--content-max)" }}
        >
          <Header />

          <div className="mt-10">
            <ScanInput
              tab={tab}
              onTabChange={setTab}
              placeholder={
                tab === "figma"
                  ? "https://figma.com/file/abc123/Acme-Design-System"
                  : PLACEHOLDERS[placeholderIdx]
              }
              onScan={onScan}
              isRunning={stageIdx !== null}
            />
          </div>

          {/* Stages cross-fade region */}
          <div
            className="mt-10"
            style={{ minHeight: stageIdx !== null ? 140 : 0 }}
          >
            <AnimatePresence mode="wait">
              {stageIdx !== null && (
                <motion.div
                  key={stageIdx}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
                >
                  <StageRow stage={STAGES[stageIdx]} durationMs={STAGE_MS} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <AnimatePresence>
            {showResults && (
              <motion.div
                key="results"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{
                  duration: RESULTS_ENTER_MS / 1000,
                  ease: [0.32, 0.72, 0, 1],
                }}
                className="mt-8"
              >
                <ResultsPanel onViewReport={() => router.push("/")} />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-16">
            <WhatYouGetCards />
          </div>

          <div className="mt-16">
            <HowItWorks />
          </div>

          <Footer />
        </div>
      </main>

      <Toast message={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function Header() {
  return (
    <div className="flex flex-col gap-3 max-w-3xl">
      <span
        style={{
          fontFamily: "var(--font-mono-display)",
          fontSize: 11,
          letterSpacing: "0.10em",
          textTransform: "uppercase",
          color: "var(--slate)",
        }}
      >
        Pulse Scan
      </span>
      <h1
        style={{
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 32,
          fontWeight: 600,
          color: "var(--ink)",
          margin: 0,
          letterSpacing: "-0.015em",
          lineHeight: 1.15,
        }}
      >
        Get insights in 60 seconds
      </h1>
      <p
        style={{
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 16,
          color: "var(--graphite)",
          margin: 0,
          lineHeight: 1.5,
          maxWidth: 640,
        }}
      >
        Drop in a Figma file or deployed URL. Pulse identifies friction zones,
        accessibility issues, and design system drift — no instrumentation
        required.
      </p>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function ScanInput({
  tab,
  onTabChange,
  placeholder,
  onScan,
  isRunning,
}: {
  tab: Tab;
  onTabChange: (t: Tab) => void;
  placeholder: string;
  onScan: () => void;
  isRunning: boolean;
}) {
  return (
    <div
      style={{
        background: "var(--cream)",
        borderRadius: 20,
        border: "1px solid var(--warm-gray-100)",
        padding: 40,
        maxWidth: 720,
        margin: "0 auto",
      }}
    >
      <div className="flex" style={{ borderBottom: "1px solid var(--warm-gray-100)", gap: 24 }}>
        {(["url", "figma"] as const).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => onTabChange(id)}
            style={{
              border: 0,
              background: "transparent",
              padding: "0 0 12px 0",
              fontFamily: "var(--font-geist), sans-serif",
              fontSize: 13,
              fontWeight: 500,
              color: tab === id ? "var(--ink)" : "var(--graphite)",
              cursor: "pointer",
              borderBottom:
                tab === id ? "2px solid var(--ink)" : "2px solid transparent",
              marginBottom: -1,
              letterSpacing: "-0.005em",
            }}
          >
            {id === "url" ? "URL" : "Figma file"}
          </button>
        ))}
      </div>

      <div
        className="flex items-center"
        style={{
          marginTop: 20,
          height: 64,
          background: "var(--paper)",
          border: "1px solid var(--warm-gray-100)",
          borderRadius: 12,
          paddingLeft: 16,
          paddingRight: 8,
          gap: 12,
        }}
      >
        <span
          aria-hidden
          style={{
            flex: 1,
            minWidth: 0,
            overflow: "hidden",
            whiteSpace: "nowrap",
            textOverflow: "ellipsis",
            fontFamily: "var(--font-mono), monospace",
            fontSize: 13,
            color: "var(--slate)",
            opacity: 0.85,
          }}
        >
          {placeholder}
        </span>
        <button
          type="button"
          onClick={onScan}
          disabled={isRunning}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            background: "var(--ink)",
            color: "var(--paper)",
            border: 0,
            padding: "12px 24px",
            borderRadius: 999,
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 14,
            fontWeight: 500,
            cursor: isRunning ? "default" : "pointer",
            opacity: isRunning ? 0.5 : 1,
            transition: "opacity 140ms var(--ease-base)",
            whiteSpace: "nowrap",
          }}
        >
          Scan now
          <ArrowRight size={14} strokeWidth={2} aria-hidden />
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function StageRow({
  stage,
  durationMs,
}: {
  stage: (typeof STAGES)[number];
  durationMs: number;
}) {
  // Cycle the counter line every durationMs/(N+1).
  const [counterIdx, setCounterIdx] = useState(0);
  useEffect(() => {
    const tick = durationMs / stage.counters.length;
    const id = window.setInterval(() => {
      setCounterIdx((i) => Math.min(stage.counters.length - 1, i + 1));
    }, tick);
    return () => window.clearInterval(id);
  }, [durationMs, stage.counters.length]);

  return (
    <div
      style={{
        maxWidth: 720,
        margin: "0 auto",
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      <span
        style={{
          fontFamily: "var(--font-mono-display)",
          fontSize: 11,
          letterSpacing: "0.10em",
          textTransform: "uppercase",
          color: "var(--slate)",
        }}
      >
        {stage.eyebrow}
      </span>
      <span
        style={{
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 16,
          color: "var(--ink)",
          letterSpacing: "-0.005em",
        }}
      >
        {stage.title}
      </span>
      <ProgressBar durationMs={durationMs} />
      <span
        style={{
          fontFamily: "var(--font-mono), monospace",
          fontSize: 11,
          letterSpacing: "0.04em",
          color: "var(--slate)",
          minHeight: 14,
          transition: "opacity 200ms var(--ease-base)",
        }}
      >
        {stage.counters[counterIdx]}
      </span>
    </div>
  );
}

function ProgressBar({ durationMs }: { durationMs: number }) {
  return (
    <div
      style={{
        height: 4,
        width: "100%",
        background: "var(--warm-gray-100)",
        borderRadius: 999,
        overflow: "hidden",
      }}
    >
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: durationMs / 1000, ease: "linear" }}
        style={{
          height: "100%",
          width: "100%",
          background: "var(--accent)",
          transformOrigin: "left center",
        }}
      />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function ResultsPanel({ onViewReport }: { onViewReport: () => void }) {
  return (
    <div style={{ maxWidth: 960, margin: "0 auto" }}>
      <div
        style={{
          height: 1,
          background: "var(--warm-gray-100)",
          marginBottom: 24,
        }}
      />
      <span
        style={{
          fontFamily: "var(--font-mono-display)",
          fontSize: 11,
          letterSpacing: "0.10em",
          textTransform: "uppercase",
          color: "var(--friction-cool)",
        }}
      >
        Scan complete · 4.8s
      </span>
      <div className="mt-4 flex items-baseline gap-3 flex-wrap">
        <span
          style={{
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 32,
            fontWeight: 600,
            color: "var(--ink)",
            letterSpacing: "-0.015em",
          }}
        >
          12 issues found
        </span>
        <span
          style={{
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 14,
            color: "var(--graphite)",
          }}
        >
          across 124 components on 3 pages
        </span>
      </div>

      <div
        className="mt-6 grid grid-cols-1 md:grid-cols-3"
        style={{ gap: 14 }}
      >
        <SeverityCard
          color="var(--sev-critical)"
          title="3 critical"
          subtitle="Likely WCAG violations"
        />
        <SeverityCard
          color="var(--sev-medium)"
          title="6 medium"
          subtitle="Component drift or pattern issues"
        />
        <SeverityCard
          color="var(--sev-info)"
          title="3 informational"
          subtitle="Optimization opportunities"
        />
      </div>

      <div className="mt-6">
        <button
          type="button"
          onClick={onViewReport}
          className="cta-view-report"
          style={{
            background: "transparent",
            border: 0,
            padding: 0,
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 14,
            fontWeight: 500,
            color: "var(--accent)",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          View full report
          <ArrowRight size={14} strokeWidth={2} aria-hidden />
        </button>
      </div>
      <style jsx>{`
        :global(.cta-view-report:hover) {
          text-decoration: underline;
          text-underline-offset: 3px;
        }
      `}</style>
    </div>
  );
}

function SeverityCard({
  color,
  title,
  subtitle,
}: {
  color: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div
      style={{
        background: "var(--paper)",
        border: "1px solid var(--warm-gray-100)",
        borderRadius: 14,
        padding: 22,
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      <span
        aria-hidden
        style={{
          width: 8,
          height: 8,
          borderRadius: 999,
          background: color,
        }}
      />
      <span
        style={{
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 18,
          fontWeight: 600,
          color: "var(--ink)",
          letterSpacing: "-0.005em",
        }}
      >
        {title}
      </span>
      <span
        style={{
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 12,
          color: "var(--graphite)",
        }}
      >
        {subtitle}
      </span>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function WhatYouGetCards() {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-3"
      style={{ gap: 16 }}
    >
      <WhatCard
        Icon={ComponentIcon}
        title="Component-level diagnosis"
        body="Every issue maps to a specific design system component, with production usage count and severity score. Designers know exactly which Button variant is failing and how to fix it."
      />
      <WhatCard
        Icon={Shield}
        title="WCAG verification"
        body="Accessibility issues are ranked alongside UX issues, with specific WCAG criteria, contrast measurements, and proposed code fixes that respect your design tokens."
      />
      <WhatCard
        Icon={FileText}
        title="Executive briefing"
        body="Auto-generated weekly briefs translate friction into business metrics — engineering hours saved, accessibility risk reduced, retention impact projected. Forward to your VP of Design."
      />
    </div>
  );
}

function WhatCard({
  Icon,
  title,
  body,
}: {
  Icon: typeof ComponentIcon;
  title: string;
  body: string;
}) {
  return (
    <div
      style={{
        background: "var(--cream)",
        border: "1px solid var(--warm-gray-100)",
        borderRadius: 14,
        padding: 28,
        display: "flex",
        flexDirection: "column",
        gap: 14,
      }}
    >
      <Icon size={24} strokeWidth={1.6} style={{ color: "var(--accent)" }} />
      <span
        style={{
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 16,
          fontWeight: 600,
          color: "var(--ink)",
          letterSpacing: "-0.005em",
        }}
      >
        {title}
      </span>
      <span
        style={{
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 14,
          color: "var(--graphite)",
          lineHeight: 1.5,
        }}
      >
        {body}
      </span>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

const HOW_IT_WORKS = [
  {
    n: "01",
    title: "Drop a URL or Figma file",
    body:
      "Pulse scans your interface in seconds — no SDK install, no instrumentation, no production access needed.",
  },
  {
    n: "02",
    title: "Get a complete report",
    body:
      "Component-anchored diagnoses, ranked by severity, with code-level fix recommendations and WCAG verification.",
  },
  {
    n: "03",
    title: "Connect for live monitoring",
    body:
      "Optionally connect to your design system and production data for ongoing monitoring with weekly executive briefs.",
  },
];

function HowItWorks() {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        borderTop: "1px solid var(--warm-gray-100)",
        borderBottom: "1px solid var(--warm-gray-100)",
      }}
    >
      {HOW_IT_WORKS.map((step, i) => (
        <div
          key={step.n}
          style={{
            padding: "28px 24px",
            display: "flex",
            flexDirection: "column",
            gap: 10,
            borderRight:
              i < HOW_IT_WORKS.length - 1
                ? "1px solid var(--warm-gray-100)"
                : "none",
          }}
        >
          <span
            style={{
              fontFamily: "var(--font-mono-display)",
              fontSize: 24,
              color: "var(--slate)",
              letterSpacing: "-0.01em",
            }}
          >
            {step.n}
          </span>
          <span
            style={{
              fontFamily: "var(--font-geist), sans-serif",
              fontSize: 16,
              fontWeight: 600,
              color: "var(--ink)",
              letterSpacing: "-0.005em",
            }}
          >
            {step.title}
          </span>
          <span
            style={{
              fontFamily: "var(--font-geist), sans-serif",
              fontSize: 14,
              color: "var(--graphite)",
              lineHeight: 1.5,
            }}
          >
            {step.body}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────── */

function Footer() {
  return (
    <div
      className="mt-16 pb-6"
      style={{
        fontFamily: "var(--font-geist), sans-serif",
        fontSize: 12,
        fontStyle: "italic",
        color: "var(--slate)",
        textAlign: "center",
      }}
    >
      Pulse · UX intelligence for design teams · v0.1
    </div>
  );
}
