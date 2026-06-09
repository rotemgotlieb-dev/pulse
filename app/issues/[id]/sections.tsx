"use client";

/**
 * Phase 8b sections: Generate Fix panel, WCAG verification, Session
 * evidence, Related issues, Principle tooltip, Page footer.
 *
 * Top-level organisation here keeps DeepDiveClient.tsx focused on layout
 * orchestration. Each section is a pure presentational component that
 * receives data + reducedMotion and renders without any cross-section
 * coupling. The principle popover is the one exception — its open/close
 * state lives in DeepDiveClient and is threaded down so a click outside
 * the page-level handler can close it.
 */

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowUp,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Ear,
  Keyboard,
  X as XIcon,
} from "lucide-react";
import { getSeverityColor, type Severity } from "@/lib/utils";

/* ────────────────────────────────────────────────────────────────────────── */
/* TYPES (re-declared local to this module to avoid cyclic import)           */
/* ────────────────────────────────────────────────────────────────────────── */

export type DiffLine = {
  type: "context" | "add" | "remove";
  text: string;
};

export type DeepIssueImplementation = {
  recommendationIndex: number;
  diff: DiffLine[];
  filesChanged: number;
  linesAdded: number;
  linesRemoved: number;
  affectedInstances: number;
};

export type DeepIssueWCAG = {
  criterion: string;
  name: string;
  description: string;
  current: { value: string; label: string };
  fixed: { value: string; label: string };
  preserved: string[];
};

export type DeepIssueSession = {
  userId: string;
  duration: string;
  device: string;
  outcome: "abandoned" | "succeeded-after-n-tries";
  attemptCount?: number;
};

export type RelatedIssueRef = {
  id: string;
  title: string;
  severity: Severity;
  component: string;
  productionUsageCount: number;
  affectedSessions: string;
  recentSpike: string;
};

export type PrincipleEntry = {
  body: string;
  learnMore: string;
};

const EASE = [0.32, 0.72, 0, 1] as const;

/* ════════════════════════════════════════════════════════════════════════ */
/* GENERATE FIX PANEL                                                       */
/* ════════════════════════════════════════════════════════════════════════ */

/**
 * Inline panel that expands beneath a recommendation card. Renders the
 * proposed code change as a unified diff (pure HTML/CSS — no syntax library)
 * plus a meta breakdown row + "Verify in dev →" inert affordance.
 *
 * Mount sequence:
 *   - height auto-grows from 0 (motion handles "auto" measurement)
 *   - opacity 0 → 1
 *   - inner content slides up 8 → 0
 *   - 320 ms expand / 240 ms collapse
 * On expand, scrolls page so panel bottom sits ~24 px above viewport bottom
 * if it's currently below the fold.
 */
export function GenerateFixPanel({
  implementation,
  reducedMotion,
}: {
  implementation: DeepIssueImplementation | undefined;
  reducedMotion: boolean;
}) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [copied, setCopied] = useState(false);

  /* Smooth scroll-into-view for the expanded panel bottom — only fires when
   * the bottom is below the viewport, avoiding aggressive scroll on already-
   * visible expansions. */
  useEffect(() => {
    if (reducedMotion) return;
    const id = window.setTimeout(() => {
      const el = wrapperRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const slack = 24;
      const overflow = rect.bottom - (window.innerHeight - slack);
      if (overflow > 0) {
        window.scrollBy({ top: overflow, behavior: "smooth" });
      }
    }, 340);
    return () => window.clearTimeout(id);
  }, [reducedMotion]);

  const diffText = useMemo(() => {
    if (!implementation) return "";
    return implementation.diff
      .map((line) =>
        line.type === "add" ? `+${line.text}` :
        line.type === "remove" ? `-${line.text}` :
        ` ${line.text}`,
      )
      .join("\n");
  }, [implementation]);

  const onCopy = async () => {
    if (!diffText) return;
    try {
      await navigator.clipboard.writeText(diffText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      /* clipboard unavailable — silent no-op (the affordance is decorative
       * in degraded environments; spec says inert acceptable). */
    }
  };

  return (
    <motion.div
      key="panel"
      initial={reducedMotion ? false : { height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.32, ease: EASE }}
      style={{ overflow: "hidden", marginTop: 16 }}
    >
      <motion.div
        ref={wrapperRef}
        initial={reducedMotion ? false : { y: 8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 8, opacity: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.28, ease: EASE, delay: reducedMotion ? 0 : 0.04 }}
        style={{
          background: "var(--paper)",
          border: "1px solid var(--warm-gray-100)",
          borderRadius: 14,
          padding: 28,
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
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
            Proposed change
          </span>
          <button
            type="button"
            onClick={onCopy}
            disabled={!implementation || implementation.diff.length === 0}
            className="diff-copy"
            aria-label="Copy diff"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              background: "transparent",
              border: 0,
              padding: "4px 6px",
              borderRadius: 4,
              cursor: "pointer",
              color: "var(--graphite)",
              fontFamily: "var(--font-geist), sans-serif",
              fontWeight: 500,
              fontSize: 11,
              transition: "color 120ms var(--ease-base)",
            }}
          >
            {copied ? (
              <>
                <Check size={12} strokeWidth={2} aria-hidden />
                Copied
              </>
            ) : (
              <>
                <Copy size={12} strokeWidth={1.8} aria-hidden />
                Copy
              </>
            )}
          </button>
        </div>

        {/* Diff */}
        <div
          style={{
            marginTop: 16,
            background: "var(--cream)",
            border: "1px solid var(--warm-gray-50)",
            borderRadius: 10,
            padding: 20,
            fontFamily: "var(--font-mono), monospace",
            fontSize: 13,
            lineHeight: 1.7,
            overflowX: "auto",
          }}
        >
          {(implementation?.diff.length ?? 0) === 0 ? (
            <div
              style={{
                fontFamily: "var(--font-geist), sans-serif",
                fontSize: 13,
                color: "var(--slate)",
                fontStyle: "italic",
              }}
            >
              Diff preview coming soon
            </div>
          ) : (
            implementation!.diff.map((line, i) => (
              <DiffLineRow key={i} line={line} />
            ))
          )}
        </div>

        {/* Breakdown row */}
        {implementation && implementation.diff.length > 1 && (
          <div
            style={{
              marginTop: 16,
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              alignItems: "center",
            }}
          >
            <DiffMetaPill text={`${implementation.filesChanged} file${implementation.filesChanged === 1 ? "" : "s"} changed`} />
            <DiffMetaPill text={`+${implementation.linesAdded} lines, -${implementation.linesRemoved} line${implementation.linesRemoved === 1 ? "" : "s"}`} />
            {implementation.affectedInstances > 0 && (
              <DiffMetaPill text={`Affects ${implementation.affectedInstances.toLocaleString("en-US")} component instances`} />
            )}
          </div>
        )}

        {/* Verify in dev affordance */}
        <div style={{ marginTop: 12 }}>
          <span
            className="verify-in-dev"
            style={{
              fontFamily: "var(--font-geist), sans-serif",
              fontSize: 12,
              color: "var(--accent)",
              cursor: "default",
              transition: "color 120ms var(--ease-base)",
            }}
          >
            Verify in dev →
          </span>
        </div>

        <style jsx>{`
          :global(.diff-copy:hover) {
            color: var(--ink) !important;
          }
          :global(.verify-in-dev:hover) {
            color: var(--accent-ink) !important;
            text-decoration: underline;
            text-underline-offset: 2px;
          }
        `}</style>
      </motion.div>
    </motion.div>
  );
}

function DiffLineRow({ line }: { line: DiffLine }) {
  const isAdd = line.type === "add";
  const isRem = line.type === "remove";
  const bg =
    isAdd ? "rgba(111, 207, 191, 0.08)" :
    isRem ? "rgba(201, 62, 62, 0.08)"   :
    "transparent";
  const markerColor =
    isAdd ? "var(--friction-cool)" :
    isRem ? "var(--sev-critical)"   :
    "var(--slate)";
  const textColor = isRem ? "var(--graphite)" : isAdd ? "var(--ink)" : "var(--graphite)";
  const marker = isAdd ? "+" : isRem ? "-" : " ";

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "24px 1fr",
        background: bg,
        marginInline: -20,
        paddingInline: 20,
        whiteSpace: "pre",
      }}
    >
      <span style={{ color: markerColor, userSelect: "none" }}>{marker}</span>
      <span
        style={{
          color: textColor,
          textDecoration: isRem ? "line-through" : "none",
        }}
      >
        {line.text}
      </span>
    </div>
  );
}

function DiffMetaPill({ text }: { text: string }) {
  return (
    <span
      style={{
        background: "var(--warm-gray-50)",
        borderRadius: 6,
        padding: "5px 10px",
        fontFamily: "var(--font-mono), monospace",
        fontSize: 11,
        color: "var(--graphite)",
        letterSpacing: "0.02em",
      }}
    >
      {text}
    </span>
  );
}

/* ════════════════════════════════════════════════════════════════════════ */
/* WCAG VERIFICATION                                                         */
/* ════════════════════════════════════════════════════════════════════════ */

const PRESERVED_ICONS: Record<string, typeof Check> = {
  "Contrast ratio maintained": Check,
  "Keyboard accessibility unchanged": Keyboard,
  "Screen reader semantics preserved": Ear,
};

export function WCAGVerification({
  data,
  reducedMotion,
}: {
  data: DeepIssueWCAG;
  reducedMotion: boolean;
}) {
  return (
    <motion.section
      initial={reducedMotion ? false : { opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.42, ease: EASE }}
      style={{ marginTop: 48 }}
    >
      <div
        style={{
          background: "var(--cream)",
          border: "1px solid var(--warm-gray-100)",
          borderRadius: 14,
          padding: 28,
        }}
      >
        {/* Heading */}
        <div
          style={{
            fontFamily: "var(--font-mono), monospace",
            fontSize: 11,
            letterSpacing: "0.10em",
            textTransform: "uppercase",
            color: "var(--slate)",
          }}
        >
          Accessibility verification
        </div>
        <h2
          style={{
            marginTop: 6,
            fontFamily: "var(--font-geist), sans-serif",
            fontWeight: 600,
            fontSize: 17,
            color: "var(--ink)",
            letterSpacing: "-0.005em",
          }}
        >
          WCAG {data.criterion} · {data.name}
        </h2>
        <p
          style={{
            marginTop: 10,
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 14,
            lineHeight: 1.6,
            color: "var(--graphite)",
            maxWidth: 640,
            letterSpacing: "-0.005em",
          }}
        >
          {data.description}
        </p>

        {/* Compact comparison row */}
        <div
          style={{
            marginTop: 24,
            display: "grid",
            gridTemplateColumns: "1fr auto 1fr",
            alignItems: "center",
            gap: 16,
            maxWidth: 520,
          }}
        >
          <CompareCell label="CURRENT" value={data.current.value} sub={data.current.label} valueColor="var(--sev-critical)" />
          <ArrowRight size={20} strokeWidth={1.6} style={{ color: "var(--slate)" }} aria-hidden />
          <CompareCell label="FIXED" value={data.fixed.value} sub={data.fixed.label} valueColor="var(--friction-cool)" />
        </div>

        {/* Preserved pills */}
        <div
          style={{
            marginTop: 24,
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          {data.preserved.map((p) => {
            const Icon = PRESERVED_ICONS[p] ?? Check;
            return (
              <span
                key={p}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  background: "var(--warm-gray-50)",
                  border: "1px solid var(--warm-gray-100)",
                  borderRadius: 6,
                  padding: "8px 12px",
                  fontFamily: "var(--font-mono), monospace",
                  fontSize: 11,
                  color: "var(--graphite)",
                }}
              >
                <Icon
                  size={12}
                  strokeWidth={2}
                  style={{ color: "var(--friction-cool)" }}
                  aria-hidden
                />
                {p}
              </span>
            );
          })}
        </div>
      </div>
    </motion.section>
  );
}

function CompareCell({
  label,
  value,
  sub,
  valueColor,
}: {
  label: string;
  value: string;
  sub: string;
  valueColor: string;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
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
          fontSize: 18,
          color: valueColor,
          letterSpacing: "-0.005em",
        }}
      >
        {value}
      </span>
      <span
        style={{
          fontFamily: "var(--font-mono), monospace",
          fontSize: 11,
          color: "var(--graphite)",
          letterSpacing: "0.02em",
        }}
      >
        {sub}
      </span>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════ */
/* SESSION EVIDENCE                                                          */
/* ════════════════════════════════════════════════════════════════════════ */

export function SessionEvidence({
  sessions,
  totalSessions,
  reducedMotion,
}: {
  sessions: DeepIssueSession[];
  totalSessions: string;
  reducedMotion: boolean;
}) {
  return (
    <section style={{ marginTop: 48 }}>
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 8 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.36, ease: EASE }}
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
          Session evidence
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
          {sessions.length} of {totalSessions} recent sessions
        </p>
      </motion.div>

      <div
        style={{
          marginTop: 20,
          display: "flex",
          gap: 14,
          flexWrap: "wrap",
        }}
      >
        {sessions.map((s, i) => (
          <SessionThumb key={i} session={s} index={i} reducedMotion={reducedMotion} />
        ))}
      </div>
    </section>
  );
}

function SessionThumb({
  session,
  index,
  reducedMotion,
}: {
  session: DeepIssueSession;
  index: number;
  reducedMotion: boolean;
}) {
  const [hovered, setHovered] = useState(false);

  const outcomeLabel =
    session.outcome === "abandoned"
      ? "ABANDONED"
      : `SUCCEEDED AFTER ${session.attemptCount ?? 1} TRIES`;
  const outcomeColor =
    session.outcome === "abandoned" ? "var(--sev-critical)" : "var(--friction-cool)";

  return (
    <motion.button
      type="button"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      initial={reducedMotion ? false : { opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.32, ease: EASE, delay: reducedMotion ? 0 : index * 0.06 }}
      className="session-thumb"
      style={{
        width: 180,
        height: 124,
        background: "var(--cream)",
        border: `1px solid ${hovered ? "var(--warm-gray-100)" : "var(--warm-gray-50)"}`,
        borderRadius: 10,
        overflow: "hidden",
        cursor: "default",
        padding: 0,
        position: "relative",
        textAlign: "left",
        transform: hovered ? "translateY(-2px)" : "translateY(0)",
        transition: "transform 160ms var(--ease-base), border-color 140ms var(--ease-base)",
      }}
    >
      {/* Mini wireframe + heatmap dot + cursor path */}
      <svg
        width={180}
        height={88}
        viewBox="0 0 180 88"
        aria-hidden
        style={{ display: "block" }}
      >
        {/* Three mini kanban columns */}
        {[12, 64, 116].map((x, ci) => (
          <g key={ci}>
            <rect
              x={x}
              y={10}
              width={48}
              height={68}
              rx={3}
              fill="var(--paper)"
              stroke="var(--warm-gray-100)"
              strokeWidth={0.6}
            />
            {/* Mini cards inside the column */}
            {[16, 30, 44].map((cy, ki) => (
              <rect
                key={ki}
                x={x + 4}
                y={cy}
                width={40}
                height={10}
                rx={2}
                fill="var(--warm-gray-50)"
                opacity={1 - ki * 0.18}
              />
            ))}
          </g>
        ))}

        {/* Heatmap dot — between columns 1 and 2 (the failed drop zone) */}
        <defs>
          <radialGradient id={`thumbHeat-${index}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--friction-hot)" stopOpacity="0.55" />
            <stop offset="60%" stopColor="var(--friction-hot)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--friction-hot)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={62} cy={48} r={22} fill={`url(#thumbHeat-${index})`} />

        {/* Cursor path — diagonal trace through the drop zone */}
        <path
          d="M 16 16 Q 38 30 50 44 T 62 48"
          stroke="var(--slate)"
          strokeWidth={1.2}
          strokeOpacity={0.6}
          strokeDasharray="3 3"
          fill="none"
          style={
            reducedMotion
              ? undefined
              : {
                  strokeDashoffset: hovered ? 0 : 60,
                  transition: "stroke-dashoffset 720ms var(--ease-base)",
                }
          }
        />
        {/* Cursor tip dot — small triangle */}
        <polygon
          points="60,46 66,49 62,52"
          fill="var(--ink)"
          opacity={hovered ? 0.85 : 0.55}
          style={{ transition: "opacity 160ms var(--ease-base)" }}
        />
      </svg>

      {/* Outcome label */}
      <div
        style={{
          position: "absolute",
          left: 8,
          right: 8,
          top: 70,
          fontFamily: "var(--font-mono), monospace",
          fontSize: 9,
          letterSpacing: "0.10em",
          textTransform: "uppercase",
          color: outcomeColor,
          textShadow: "0 0 4px var(--cream)",
        }}
      >
        {outcomeLabel}
      </div>

      {/* Bottom strip — two lines so 180 px width fits the full label set
          without wrapping mid-word. Top: user id (--graphite); bottom:
          duration · device (--slate). */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          background: "var(--warm-gray-50)",
          padding: "5px 10px",
          fontFamily: "var(--font-mono), monospace",
          fontSize: 9.5,
          letterSpacing: "0.04em",
          display: "flex",
          flexDirection: "column",
          gap: 1,
          lineHeight: 1.25,
        }}
      >
        <span
          style={{
            color: "var(--graphite)",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {session.userId}
        </span>
        <span style={{ color: "var(--slate)", whiteSpace: "nowrap" }}>
          {session.duration} · {session.device}
        </span>
      </div>
    </motion.button>
  );
}

/* ════════════════════════════════════════════════════════════════════════ */
/* RELATED ISSUES                                                            */
/* ════════════════════════════════════════════════════════════════════════ */

export function RelatedIssues({
  related,
  reducedMotion,
}: {
  related: RelatedIssueRef[];
  reducedMotion: boolean;
}) {
  if (related.length === 0) return null;

  return (
    <section style={{ marginTop: 48 }}>
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 8 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.36, ease: EASE }}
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
          Related issues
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
          Same component or pattern
        </p>
      </motion.div>

      <div
        style={{
          marginTop: 20,
          display: "flex",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        {related.map((r) => (
          <RelatedCard key={r.id} ref_={r} />
        ))}
      </div>
    </section>
  );
}

function RelatedCard({ ref_ }: { ref_: RelatedIssueRef }) {
  const sevColor = getSeverityColor(ref_.severity);
  const trendStr = ref_.recentSpike;
  const trendColor = /^\+/.test(trendStr)
    ? "var(--sev-critical)"
    : /^−|^-/.test(trendStr)
      ? "var(--friction-cool)"
      : "var(--slate)";

  const usage =
    ref_.productionUsageCount >= 1000
      ? `${(ref_.productionUsageCount / 1000).toFixed(1).replace(/\.0$/, "")}k instances`
      : ref_.productionUsageCount > 0
        ? `${ref_.productionUsageCount.toLocaleString("en-US")} instances`
        : "n/a";

  return (
    <Link
      href={`/issues/${ref_.id}`}
      className="related-card"
      style={{
        width: 360,
        background: "var(--cream)",
        border: "1px solid var(--warm-gray-100)",
        borderRadius: 14,
        padding: 20,
        textDecoration: "none",
        display: "block",
        transition: "background 140ms var(--ease-base), transform 160ms var(--ease-base)",
      }}
    >
      {/* Top row */}
      <div className="flex items-center" style={{ gap: 8 }}>
        <span
          aria-hidden
          style={{
            width: 8,
            height: 8,
            borderRadius: 999,
            background: sevColor,
            display: "inline-block",
            flexShrink: 0,
          }}
        />
        <span
          style={{
            fontFamily: "var(--font-mono), monospace",
            fontSize: 12,
            color: "var(--ink)",
            fontWeight: 500,
          }}
        >
          {ref_.component}
        </span>
        <span aria-hidden style={{ color: "var(--slate)", fontSize: 11 }}>·</span>
        <span
          style={{
            fontFamily: "var(--font-mono), monospace",
            fontSize: 11,
            color: "var(--slate)",
          }}
        >
          {usage}
        </span>
      </div>

      {/* Title */}
      <h3
        style={{
          marginTop: 10,
          fontFamily: "var(--font-geist), sans-serif",
          fontWeight: 600,
          fontSize: 14,
          lineHeight: 1.35,
          color: "var(--ink)",
          letterSpacing: "-0.005em",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {ref_.title}
      </h3>

      {/* Bottom meta */}
      <div
        style={{
          marginTop: 12,
          fontFamily: "var(--font-mono), monospace",
          fontSize: 11,
          color: "var(--slate)",
          letterSpacing: "0.02em",
          display: "flex",
          alignItems: "center",
          gap: 6,
        }}
      >
        <span>{ref_.affectedSessions} users</span>
        {trendStr && (
          <>
            <span aria-hidden>·</span>
            <span style={{ color: trendColor }}>
              {/^\+/.test(trendStr) ? "↑" : /^−|^-/.test(trendStr) ? "↓" : "→"}{" "}
              {trendStr.replace(/^[+−-]/, "")} week
            </span>
          </>
        )}
      </div>

      <style jsx>{`
        :global(.related-card:hover) {
          background: var(--warm-gray-50) !important;
          transform: translateY(-1px);
        }
      `}</style>
    </Link>
  );
}

/* ════════════════════════════════════════════════════════════════════════ */
/* PRINCIPLE TOOLTIP (popover)                                              */
/* ════════════════════════════════════════════════════════════════════════ */

export function PrincipleTooltip({
  principleName,
  entry,
  open,
  onClose,
  anchorRef,
}: {
  principleName: string;
  entry: PrincipleEntry | null;
  open: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLElement | null>;
}) {
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const onClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (popoverRef.current?.contains(target)) return;
      if (anchorRef.current?.contains(target)) return;
      onClose();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open, onClose, anchorRef]);

  if (!open || !entry) return null;

  return (
    <motion.div
      ref={popoverRef}
      role="dialog"
      aria-labelledby={titleId}
      initial={{ opacity: 0, y: -4, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -4, scale: 0.98 }}
      transition={{ duration: 0.18, ease: EASE }}
      style={{
        position: "absolute",
        top: "calc(100% + 10px)",
        left: 0,
        zIndex: 40,
        width: 320,
        background: "var(--ink)",
        color: "var(--paper)",
        borderRadius: 10,
        padding: 16,
        boxShadow: "0 8px 28px rgba(40, 30, 20, 0.18)",
      }}
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        style={{
          position: "absolute",
          top: 8,
          right: 8,
          width: 22,
          height: 22,
          display: "grid",
          placeItems: "center",
          background: "transparent",
          color: "rgba(247, 246, 242, 0.6)",
          border: 0,
          borderRadius: 999,
          cursor: "pointer",
        }}
      >
        <XIcon size={12} strokeWidth={2} />
      </button>
      <h4
        id={titleId}
        style={{
          fontFamily: "var(--font-geist), sans-serif",
          fontWeight: 600,
          fontSize: 13,
          color: "var(--paper)",
          letterSpacing: "-0.005em",
          marginRight: 22,
        }}
      >
        {principleName}
      </h4>
      <p
        style={{
          marginTop: 8,
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 12,
          lineHeight: 1.55,
          color: "rgba(247, 246, 242, 0.8)",
          letterSpacing: "-0.005em",
        }}
      >
        {entry.body}
      </p>
      <div
        style={{
          marginTop: 12,
          display: "flex",
          justifyContent: "flex-end",
        }}
      >
        <a
          href={entry.learnMore}
          onClick={(e) => {
            // Placeholder — # link, prevent jump-to-top.
            e.preventDefault();
          }}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            fontFamily: "var(--font-geist), sans-serif",
            fontWeight: 500,
            fontSize: 11,
            color: "var(--paper)",
            textDecoration: "none",
            opacity: 0.85,
          }}
        >
          Learn more <ArrowRight size={11} strokeWidth={2} aria-hidden />
        </a>
      </div>
    </motion.div>
  );
}

/* ════════════════════════════════════════════════════════════════════════ */
/* PAGE FOOTER                                                              */
/* ════════════════════════════════════════════════════════════════════════ */

export function PageFooter() {
  const onBackToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer
      style={{
        marginTop: 48,
        paddingTop: 24,
        paddingBottom: 32,
        borderTop: "1px solid var(--warm-gray-50)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
      }}
    >
      <Link
        href="/"
        className="footer-back"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 13,
          color: "var(--graphite)",
          transition: "color 120ms var(--ease-base)",
          textDecoration: "none",
        }}
      >
        <ArrowLeft size={14} strokeWidth={1.8} aria-hidden />
        Back to canvas
      </Link>
      <button
        type="button"
        onClick={onBackToTop}
        className="footer-top"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          background: "transparent",
          border: 0,
          padding: 0,
          cursor: "pointer",
          fontFamily: "var(--font-geist), sans-serif",
          fontSize: 12,
          color: "var(--slate)",
          transition: "color 120ms var(--ease-base)",
        }}
      >
        <ArrowUp size={13} strokeWidth={1.8} aria-hidden />
        Back to top
      </button>

      <style jsx>{`
        :global(.footer-back:hover),
        :global(.footer-top:hover) {
          color: var(--ink) !important;
        }
      `}</style>
    </footer>
  );
}
