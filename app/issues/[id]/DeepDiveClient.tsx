"use client";

/**
 * Issue deep-dive — Phase 8a scope.
 *
 * Layout (top to bottom):
 *   1. Breadcrumb / back nav
 *   2. Issue header (severity dot + component anchor + title + metadata)
 *   3. Hero metrics strip (4 columns in a single --cream card)
 *   4. AI diagnosis block (centerpiece — diagnosis body + reasoning + via-pill)
 *   5. Recommendation cards (3 stacked, ranked by projected impact)
 *
 * Mount stagger (top-down): header 180 ms, metrics 220 ms, diagnosis 280 ms,
 * recommendations 200 ms each cascading 80 ms apart. The severity dot ticks
 * +5° on mount as a signature micro-touch. Reduced-motion snaps everything
 * to final state.
 *
 * Phase 8b will add: Generate Fix panel, WCAG verification, session-evidence
 * thumbnails, related issues, principle tooltip, View-implementation wiring.
 */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  ArrowLeft,
  Layers,
  FileText,
  Sparkles,
  MousePointerClick,
  Users,
  Ruler,
  BarChart3,
  TrendingUp,
  HelpCircle,
  type LucideIcon,
} from "lucide-react";
import { getSeverityColor, type Severity } from "@/lib/utils";
import {
  GenerateFixPanel,
  WCAGVerification,
  SessionEvidence,
  RelatedIssues,
  PrincipleTooltip,
  PageFooter,
  type DeepIssueImplementation,
  type DeepIssueWCAG,
  type DeepIssueSession,
  type RelatedIssueRef,
  type PrincipleEntry,
} from "./sections";

export type RelatedIssueDeepRef = RelatedIssueRef;
export type { PrincipleEntry } from "./sections";

/* ────────────────────────────────────────────────────────────────────────── */
/* TYPES                                                                      */
/* ────────────────────────────────────────────────────────────────────────── */

export type DeepIssueRecommendation = {
  title: string;
  difficulty: "QUICK WIN" | "MEDIUM EFFORT" | "SIGNIFICANT CHANGE" | string;
  body: string;
  impact: string;
  effort: string;
  wcag?: string;
};

export type DeepIssueHeroMetrics = {
  affectedLabel: string;
  affectedSubtitle: string;
  sessions: string;
  sessionsSubtitle: string;
  sessionsTrend: "up" | "down" | "flat";
  confidence: string;
  confidenceSubtitle: string;
  impactValue: string;
  impactSubtitle: string;
};

export type DeepIssue = {
  id: string;
  title: string;
  severity: Severity;
  page: string;
  component: string;
  diagnosis: string;
  uxPrinciple: string;
  wcagCriteria: string | null;
  firstDetected: string;
  lastDetected: string;
  affectedUsers: number;
  evidence: { affectedSessions: string; topSegment: string; recentSpike: string };
  relatedIssueIds?: string[];
  // Phase 8a fields
  deepDiagnosis: string;
  reasoning: { icon: string; text: string }[];
  recommendations: DeepIssueRecommendation[];
  heroMetrics: DeepIssueHeroMetrics;
  // Phase 8b fields
  implementations: DeepIssueImplementation[];
  wcagVerification?: DeepIssueWCAG;
  sessionEvidence?: DeepIssueSession[];
};

const ICON_MAP: Record<string, LucideIcon> = {
  MousePointerClick,
  Users,
  Ruler,
  BarChart3,
  TrendingUp,
};

/* ────────────────────────────────────────────────────────────────────────── */

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

function formatDate(iso: string): string {
  // "2026-02-09" → "FEB 9, 2026"
  const d = new Date(iso + "T00:00:00Z");
  if (Number.isNaN(d.getTime())) return iso;
  const month = d.toLocaleString("en-US", { month: "short", timeZone: "UTC" }).toUpperCase();
  return `${month} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

function formatInstances(n: number): string {
  if (n === 0) return "Unknown usage";
  const formatted =
    n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : n.toLocaleString("en-US");
  return `${formatted} instances across the codebase`;
}

/* ────────────────────────────────────────────────────────────────────────── */
/* PAGE                                                                       */
/* ────────────────────────────────────────────────────────────────────────── */

export function DeepDiveClient({
  issue,
  productionUsageCount,
  relatedIssues,
  principle,
}: {
  issue: DeepIssue;
  productionUsageCount: number;
  relatedIssues: RelatedIssueRef[];
  principle: PrincipleEntry | null;
}) {
  const reducedMotion = useReducedMotion();
  const [tooltipOpen, setTooltipOpen] = useState(false);

  return (
    <div className="min-h-screen bg-paper text-ink flex">
      <LeftRail />

      <main className="flex-1 min-w-0">
        <div
          className="mx-auto px-12 lg:px-16 py-8 xl:py-12"
          style={{ maxWidth: "var(--content-max)" }}
        >
          <Breadcrumb pageName={issue.page} issueId={issue.id} />

          <Header
            issue={issue}
            productionUsageCount={productionUsageCount}
            reducedMotion={reducedMotion}
          />

          <HeroMetricsStrip metrics={issue.heroMetrics} reducedMotion={reducedMotion} />

          <DiagnosisBlock
            issue={issue}
            reducedMotion={reducedMotion}
            principle={principle}
            tooltipOpen={tooltipOpen}
            onTooltipToggle={() => setTooltipOpen((v) => !v)}
            onTooltipClose={() => setTooltipOpen(false)}
          />

          <Recommendations
            recs={issue.recommendations}
            implementations={issue.implementations ?? []}
            reducedMotion={reducedMotion}
          />

          {issue.wcagVerification && (
            <WCAGVerification data={issue.wcagVerification} reducedMotion={reducedMotion} />
          )}

          {issue.sessionEvidence && issue.sessionEvidence.length > 0 && (
            <SessionEvidence
              sessions={issue.sessionEvidence}
              totalSessions={issue.evidence?.affectedSessions ?? "—"}
              reducedMotion={reducedMotion}
            />
          )}

          <RelatedIssues related={relatedIssues} reducedMotion={reducedMotion} />

          <PageFooter />
        </div>
      </main>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/* LEFT RAIL — duplicated from app/page.tsx so the home canvas stays untouched */
/* ────────────────────────────────────────────────────────────────────────── */

function LeftRail() {
  const items: { Icon: LucideIcon; label: string; active: boolean }[] = [
    { Icon: Activity, label: "Dashboard",  active: true  },
    { Icon: Layers,   label: "Components", active: false },
    { Icon: FileText, label: "Brief",      active: false },
  ];
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <aside
      className="shrink-0 border-r flex flex-col items-center"
      style={{
        width: "var(--rail-width)",
        borderColor: "var(--warm-gray-50)",
        background: "var(--paper)",
      }}
    >
      <div
        className="pt-6 pb-8 leading-none"
        style={{
          fontFamily: "var(--font-mono-display)",
          fontSize: 17,
          fontWeight: 600,
          letterSpacing: "-0.02em",
          color: "var(--ink)",
        }}
      >
        Pulse
      </div>
      <nav className="flex flex-col gap-2 mt-2">
        {items.map(({ Icon, label, active }) => (
          <div
            key={label}
            style={{ position: "relative" }}
            onMouseEnter={() => setHovered(label)}
            onMouseLeave={() => setHovered((h) => (h === label ? null : h))}
          >
            <Link
              href="/"
              aria-label={label}
              className="relative grid place-items-center"
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: active ? "var(--cream)" : "transparent",
                color: active ? "var(--ink)" : "var(--graphite)",
              }}
            >
              <Icon size={18} strokeWidth={1.6} />
            </Link>
            <span
              role="tooltip"
              aria-hidden={hovered !== label}
              style={{
                position: "absolute",
                left: "calc(100% + 6px)",
                top: "50%",
                transform: "translateY(-50%)",
                background: "var(--ink)",
                color: "var(--paper)",
                fontFamily: "var(--font-mono-display)",
                fontSize: 11,
                letterSpacing: "0.02em",
                padding: "4px 8px",
                borderRadius: 6,
                whiteSpace: "nowrap",
                boxShadow: "var(--shadow-card)",
                opacity: hovered === label ? 1 : 0,
                transition: "opacity 200ms var(--ease-base)",
                pointerEvents: "none",
                zIndex: 60,
              }}
            >
              {label}
            </span>
          </div>
        ))}
      </nav>
    </aside>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/* ROW 1 — BREADCRUMB                                                         */
/* ────────────────────────────────────────────────────────────────────────── */

function Breadcrumb({ pageName, issueId }: { pageName: string; issueId: string }) {
  return (
    <div
      style={{
        height: 24,
        marginTop: 32,
        display: "flex",
        alignItems: "center",
        gap: 10,
      }}
    >
      <Link
        href="/"
        className="deep-back"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 13,
          color: "var(--graphite)",
          transition: "color 120ms var(--ease-base)",
        }}
      >
        <ArrowLeft size={14} strokeWidth={1.8} aria-hidden />
        Back to canvas
      </Link>
      <span aria-hidden style={{ color: "var(--slate)", fontSize: 11 }}>·</span>
      <span
        style={{
          fontFamily: "var(--font-mono), monospace",
          fontSize: 11,
          letterSpacing: "0.10em",
          textTransform: "uppercase",
          color: "var(--slate)",
        }}
      >
        {pageName}
      </span>
      <span aria-hidden style={{ color: "var(--slate)", fontSize: 11 }}>·</span>
      <span
        style={{
          fontFamily: "var(--font-mono), monospace",
          fontSize: 11,
          letterSpacing: "0.10em",
          textTransform: "uppercase",
          color: "var(--ink)",
        }}
      >
        {issueId}
      </span>

      <style jsx>{`
        :global(.deep-back:hover) {
          color: var(--ink) !important;
        }
      `}</style>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/* ROW 2 — HEADER                                                             */
/* ────────────────────────────────────────────────────────────────────────── */

function Header({
  issue,
  productionUsageCount,
  reducedMotion,
}: {
  issue: DeepIssue;
  productionUsageCount: number;
  reducedMotion: boolean;
}) {
  const sevColor = getSeverityColor(issue.severity);
  const wcagFrag = issue.wcagCriteria ? `WCAG ${issue.wcagCriteria}` : null;

  return (
    <motion.section
      initial={reducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, ease: [0.32, 0.72, 0, 1] }}
      style={{ marginTop: 48 }}
    >
      {/* Component anchor row — severity dot + component name */}
      <div className="flex items-center gap-2.5">
        <motion.span
          aria-hidden
          initial={reducedMotion ? false : { rotate: -5, scale: 0.92 }}
          animate={{ rotate: 0, scale: 1 }}
          transition={{
            delay: 0.08,
            duration: 0.5,
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{
            width: 10,
            height: 10,
            borderRadius: 999,
            background: sevColor,
            display: "inline-block",
            // Final tilt — the spec calls for a +5° resting angle as a
            // signature micro-touch on this page.
            transform: "rotate(5deg)",
            transformOrigin: "center",
          }}
        />
        <span
          style={{
            fontFamily: "var(--font-mono), monospace",
            fontSize: 14,
            color: "var(--ink)",
            fontWeight: 500,
            letterSpacing: "0.01em",
          }}
        >
          {issue.component}
        </span>
      </div>

      {/* Production usage line */}
      <p
        style={{
          marginTop: 6,
          fontFamily: "var(--font-mono), monospace",
          fontSize: 12,
          color: "var(--slate)",
          letterSpacing: "0.01em",
        }}
      >
        {formatInstances(productionUsageCount)}
      </p>

      {/* Title */}
      <h1
        style={{
          marginTop: 18,
          fontFamily: "var(--font-geist), sans-serif",
          fontWeight: 600,
          fontSize: 32,
          lineHeight: 1.18,
          color: "var(--ink)",
          maxWidth: 720,
          letterSpacing: "-0.015em",
        }}
      >
        {issue.title}
      </h1>

      {/* Metadata row */}
      <div
        style={{
          marginTop: 14,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 8,
          fontFamily: "var(--font-mono), monospace",
          fontSize: 11,
          letterSpacing: "0.10em",
          textTransform: "uppercase",
          color: "var(--slate)",
        }}
      >
        <span>First detected {formatDate(issue.firstDetected)}</span>
        <span aria-hidden>·</span>
        <span>Last updated {formatDate(issue.lastDetected)}</span>
        {wcagFrag && (
          <>
            <span aria-hidden>·</span>
            <span>{wcagFrag}</span>
          </>
        )}
      </div>
    </motion.section>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/* ROW 3 — HERO METRICS                                                       */
/* ────────────────────────────────────────────────────────────────────────── */

function HeroMetricsStrip({
  metrics,
  reducedMotion,
}: {
  metrics: DeepIssueHeroMetrics;
  reducedMotion: boolean;
}) {
  const sessionsArrowColor =
    metrics.sessionsTrend === "up"
      ? "var(--sev-critical)"
      : metrics.sessionsTrend === "down"
        ? "var(--friction-cool)"
        : "var(--slate)";

  return (
    <motion.section
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay: 0.18,
        duration: 0.4,
        ease: [0.32, 0.72, 0, 1],
      }}
      style={{ marginTop: 48 }}
    >
      <div
        style={{
          background: "var(--cream)",
          borderRadius: 20,
          boxShadow: "var(--shadow-float)",
          padding: "32px 48px",
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
        }}
      >
        <HeroColumn label="AFFECTED USERS" value={metrics.affectedLabel} subtitle={metrics.affectedSubtitle} />
        <HeroColumn
          label="SESSIONS"
          value={metrics.sessions}
          subtitle={metrics.sessionsSubtitle}
          subtitleColor={sessionsArrowColor}
          divider
        />
        <HeroColumn label="CONFIDENCE" value={metrics.confidence} subtitle={metrics.confidenceSubtitle} divider />
        <HeroColumn label="EST. IMPACT IF FIXED" value={metrics.impactValue} subtitle={metrics.impactSubtitle} divider />
      </div>
    </motion.section>
  );
}

function HeroColumn({
  label,
  value,
  subtitle,
  subtitleColor,
  divider,
}: {
  label: string;
  value: string;
  subtitle: string;
  subtitleColor?: string;
  divider?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        gap: 6,
        borderLeft: divider ? "1px solid var(--warm-gray-50)" : "none",
        paddingLeft: divider ? 24 : 0,
        paddingRight: divider ? 0 : 24,
        minWidth: 0,
      }}
    >
      <span
        style={{
          fontFamily: "var(--font-mono), monospace",
          fontSize: 11,
          letterSpacing: "0.10em",
          textTransform: "uppercase",
          color: "var(--slate)",
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontFamily: "var(--font-geist), sans-serif",
          fontWeight: 600,
          fontSize: 28,
          color: "var(--ink)",
          lineHeight: 1.1,
          letterSpacing: "-0.01em",
        }}
      >
        {value}
      </span>
      <span
        style={{
          fontFamily: "var(--font-mono), monospace",
          fontSize: 11,
          letterSpacing: "0.02em",
          color: subtitleColor ?? "var(--slate)",
        }}
      >
        {subtitle}
      </span>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/* ROW 4 — AI DIAGNOSIS                                                       */
/* ────────────────────────────────────────────────────────────────────────── */

function DiagnosisBlock({
  issue,
  reducedMotion,
  principle,
  tooltipOpen,
  onTooltipToggle,
  onTooltipClose,
}: {
  issue: DeepIssue;
  reducedMotion: boolean;
  principle: PrincipleEntry | null;
  tooltipOpen: boolean;
  onTooltipToggle: () => void;
  onTooltipClose: () => void;
}) {
  const paragraphs = issue.deepDiagnosis.split(/\n{2,}/);
  const helpRef = useRef<HTMLButtonElement | null>(null);

  return (
    <motion.section
      initial={reducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay: 0.32,
        duration: 0.42,
        ease: [0.32, 0.72, 0, 1],
      }}
      style={{ marginTop: 32 }}
    >
      <div
        style={{
          background: "var(--cream)",
          borderRadius: 20,
          border: "1px solid var(--warm-gray-100)",
          padding: 40,
        }}
      >
        {/* Label row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontFamily: "var(--font-mono), monospace",
            fontSize: 11,
            letterSpacing: "0.10em",
            textTransform: "uppercase",
            color: "var(--slate)",
          }}
        >
          AI DIAGNOSIS
          <Sparkles
            size={14}
            strokeWidth={1.8}
            style={{ color: "var(--accent)" }}
            aria-hidden
          />
        </div>

        {/* Body */}
        <div style={{ marginTop: 24, maxWidth: 680 }}>
          {paragraphs.map((p, i) => (
            <p
              key={i}
              style={{
                fontFamily: "var(--font-geist), sans-serif",
                fontSize: 16,
                lineHeight: 1.6,
                color: "var(--ink)",
                marginTop: i === 0 ? 0 : 16,
                letterSpacing: "-0.005em",
              }}
            >
              {p}
            </p>
          ))}
        </div>

        {/* Reasoning */}
        <div
          style={{
            marginTop: 32,
            padding: "24px 0",
            borderTop: "1px solid var(--warm-gray-50)",
            borderBottom: "1px solid var(--warm-gray-50)",
          }}
        >
          <div
            style={{
              fontFamily: "var(--font-mono), monospace",
              fontSize: 11,
              letterSpacing: "0.10em",
              textTransform: "uppercase",
              color: "var(--slate)",
            }}
          >
            REASONING
          </div>
          <ul
            style={{
              marginTop: 14,
              display: "flex",
              flexDirection: "column",
              gap: 10,
              listStyle: "none",
              padding: 0,
            }}
          >
            {issue.reasoning.map((r, i) => {
              const Icon = ICON_MAP[r.icon] ?? BarChart3;
              return (
                <li
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                  }}
                >
                  <Icon
                    size={16}
                    strokeWidth={1.6}
                    style={{
                      color: "var(--slate)",
                      flexShrink: 0,
                      marginTop: 3,
                    }}
                    aria-hidden
                  />
                  <span
                    style={{
                      fontFamily: "var(--font-geist), sans-serif",
                      fontSize: 14,
                      lineHeight: 1.5,
                      color: "var(--ink)",
                      letterSpacing: "-0.005em",
                    }}
                  >
                    {r.text}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Via principle pill */}
        <div
          style={{
            marginTop: 24,
            display: "flex",
            alignItems: "center",
            gap: 10,
            position: "relative",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "var(--warm-gray-50)",
              borderRadius: 999,
              padding: "8px 14px",
            }}
          >
            <span
              style={{
                fontFamily: "var(--font-geist), sans-serif",
                fontSize: 13,
                color: "var(--slate)",
              }}
            >
              via
            </span>
            <span
              style={{
                fontFamily: "var(--font-mono), monospace",
                fontSize: 12,
                letterSpacing: "0.02em",
                color: "var(--graphite)",
              }}
            >
              {issue.uxPrinciple}
            </span>
          </span>
          <button
            ref={helpRef}
            type="button"
            aria-label={`Learn more about ${issue.uxPrinciple}`}
            aria-expanded={tooltipOpen}
            onClick={onTooltipToggle}
            className="principle-help"
            style={{
              display: "inline-grid",
              placeItems: "center",
              width: 22,
              height: 22,
              borderRadius: 999,
              border: 0,
              background: "transparent",
              color: "var(--slate)",
              cursor: "pointer",
              transition: "color 120ms var(--ease-base), background 120ms var(--ease-base)",
            }}
          >
            <HelpCircle size={14} strokeWidth={1.8} aria-hidden />
          </button>

          <AnimatePresence>
            {tooltipOpen && (
              <PrincipleTooltip
                key="popover"
                principleName={issue.uxPrinciple}
                entry={principle}
                open={tooltipOpen}
                onClose={onTooltipClose}
                anchorRef={helpRef}
              />
            )}
          </AnimatePresence>
        </div>
      </div>

      <style jsx>{`
        :global(.principle-help:hover) {
          color: var(--ink) !important;
          background: var(--warm-gray-50) !important;
        }
      `}</style>
    </motion.section>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/* ROW 5 — RECOMMENDATIONS                                                    */
/* ────────────────────────────────────────────────────────────────────────── */

function Recommendations({
  recs,
  implementations,
  reducedMotion,
}: {
  recs: DeepIssueRecommendation[];
  implementations: DeepIssueImplementation[];
  reducedMotion: boolean;
}) {
  // Single-open coordinator. Re-clicking the open card collapses it. Clicking
  // a different card collapses the previous and opens the new one.
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const onToggle = (i: number) => {
    setExpandedIndex((prev) => (prev === i ? null : i));
  };

  const implByIndex = new Map(
    implementations.map((impl) => [impl.recommendationIndex, impl]),
  );

  return (
    <section style={{ marginTop: 48 }}>
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
      >
        <h2
          style={{
            fontFamily: "var(--font-geist), sans-serif",
            fontWeight: 600,
            fontSize: 18,
            color: "var(--ink)",
            letterSpacing: "-0.005em",
          }}
        >
          Recommended fixes
        </h2>
        <p
          style={{
            marginTop: 4,
            fontFamily: "var(--font-mono), monospace",
            fontSize: 11,
            letterSpacing: "0.10em",
            textTransform: "uppercase",
            color: "var(--slate)",
          }}
        >
          Ranked by projected impact
        </p>
      </motion.div>

      <div
        style={{
          marginTop: 20,
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        {recs.map((rec, i) => (
          <RecommendationCard
            key={i}
            rec={rec}
            index={i}
            implementation={implByIndex.get(i)}
            expanded={expandedIndex === i}
            onToggle={() => onToggle(i)}
            reducedMotion={reducedMotion}
          />
        ))}
      </div>
    </section>
  );
}

function RecommendationCard({
  rec,
  index,
  implementation,
  expanded,
  onToggle,
  reducedMotion,
}: {
  rec: DeepIssueRecommendation;
  index: number;
  implementation: DeepIssueImplementation | undefined;
  expanded: boolean;
  onToggle: () => void;
  reducedMotion: boolean;
}) {
  const baseDelay = 0.6 + index * 0.08;

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: baseDelay, duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
      className="rec-card"
      data-expanded={expanded ? "true" : "false"}
      style={{
        background: expanded ? "var(--warm-gray-50)" : "var(--cream)",
        border: "1px solid var(--warm-gray-100)",
        borderRadius: 14,
        padding: 28,
        transition: "background 140ms var(--ease-base)",
      }}
    >
      {/* Top row */}
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <span
          aria-hidden
          style={{
            width: 24,
            height: 24,
            borderRadius: 999,
            background: "var(--ink)",
            color: "var(--paper)",
            display: "grid",
            placeItems: "center",
            fontFamily: "var(--font-geist), sans-serif",
            fontWeight: 600,
            fontSize: 12,
            flexShrink: 0,
          }}
        >
          {index + 1}
        </span>
        <h3
          style={{
            flex: 1,
            fontFamily: "var(--font-geist), sans-serif",
            fontWeight: 600,
            fontSize: 17,
            color: "var(--ink)",
            letterSpacing: "-0.005em",
            lineHeight: 1.3,
            minWidth: 0,
          }}
        >
          {rec.title}
        </h3>
        <span
          style={{
            fontFamily: "var(--font-mono), monospace",
            fontSize: 11,
            letterSpacing: "0.10em",
            textTransform: "uppercase",
            color: "var(--graphite)",
            border: "1px solid var(--warm-gray-100)",
            borderRadius: 6,
            padding: "5px 10px",
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          {rec.difficulty}
        </span>
      </div>

      {/* Body */}
      <p
        style={{
          marginTop: 14,
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 14,
          lineHeight: 1.6,
          color: "var(--graphite)",
          letterSpacing: "-0.005em",
          // Number-badge inset matches the title column above.
          paddingLeft: 38,
        }}
      >
        {rec.body}
      </p>

      {/* Bottom row: pills + view-implementation affordance */}
      <div
        style={{
          marginTop: 18,
          paddingLeft: 38,
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <MetaPill text={rec.impact} />
        <MetaPill text={rec.effort} />
        {rec.wcag && <MetaPill text={rec.wcag} />}
        <span style={{ flex: 1 }} />
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          className="rec-view-impl"
          style={{
            background: "transparent",
            border: 0,
            padding: 0,
            cursor: "pointer",
            fontFamily: "var(--font-geist), sans-serif",
            fontWeight: 500,
            fontSize: 13,
            color: "var(--accent)",
            transition: "color 120ms var(--ease-base)",
          }}
        >
          {expanded ? "Hide implementation ↑" : "View implementation →"}
        </button>
      </div>

      {/* Generate Fix panel (Phase 8b) — expands inline beneath the card */}
      <AnimatePresence initial={false}>
        {expanded && (
          <GenerateFixPanel
            key="panel"
            implementation={implementation}
            reducedMotion={reducedMotion}
          />
        )}
      </AnimatePresence>

      <style jsx>{`
        :global(.rec-card[data-expanded="false"]:hover) {
          background: var(--warm-gray-50) !important;
        }
        :global(.rec-view-impl:hover) {
          color: var(--accent-ink) !important;
          text-decoration: underline;
          text-underline-offset: 2px;
        }
        :global(.rec-view-impl:focus-visible) {
          outline: 2px solid var(--accent);
          outline-offset: 2px;
          border-radius: 4px;
        }
      `}</style>
    </motion.div>
  );
}

function MetaPill({ text }: { text: string }) {
  return (
    <span
      style={{
        background: "var(--warm-gray-50)",
        borderRadius: 6,
        padding: "5px 10px",
        fontFamily: "var(--font-mono), monospace",
        fontSize: 11,
        letterSpacing: "0.02em",
        color: "var(--graphite)",
      }}
    >
      {text}
    </span>
  );
}
