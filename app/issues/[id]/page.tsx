"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Sparkles,
  Users,
  TrendingUp,
  TrendingDown,
  Play,
  Calendar,
  Clock,
  Shield,
  MousePointer,
  Undo2,
  AlertTriangle,
  Wand2,
  Copy,
  Download,
  BookOpen,
} from "lucide-react";
import { PageTransition } from "@/components/layout/PageTransition";
import { Skeleton } from "@/components/ui/Skeleton";
import { PageXRay, type WireframePage } from "@/components/wireframes";
import { formatNumber, getSeverityColor, getSeverityBg } from "@/lib/utils";
import issuesData from "@/data/issues.json";
import sessionsData from "@/data/sessions.json";

const wireframePages: Record<string, WireframePage> = {
  "Task Board": "Task Board",
  "Onboarding": "Onboarding",
  "Settings": "Settings",
  "Dashboard": "Dashboard",
  "Project View": "Project View",
  "Team Members": "Team Members",
};

const behaviorIcons: Record<string, React.ElementType> = {
  click: MousePointer,
  time: Clock,
  navigation: Undo2,
  error: AlertTriangle,
};

const difficultyTags = ["Quick win", "Medium effort", "Significant change", "Quick win"];
const difficultyColors: Record<string, { color: string; bg: string }> = {
  "Quick win": { color: "var(--accent)", bg: "var(--accent-dim)" },
  "Medium effort": { color: "var(--warning)", bg: "var(--warning-dim)" },
  "Significant change": { color: "var(--info)", bg: "var(--info-dim)" },
};

const beforeAfterVisuals: Record<string, { before: React.ReactNode; after: React.ReactNode; label: string }> = {
  "ISS-001": {
    label: "SubmitButton disabled state contrast",
    before: (
      <svg viewBox="0 0 200 60" className="w-full h-full">
        <rect x="0" y="0" width="200" height="60" rx="8" fill="var(--bg-overlay)" />
        <rect x="40" y="18" width="120" height="24" rx="6" fill="var(--border-default)" opacity="0.95" />
        <text x="100" y="34" textAnchor="middle" fill="var(--text-tertiary)" fontSize="10" fontFamily="var(--font-sans)" opacity="0.9">Submit</text>
        <text x="100" y="52" textAnchor="middle" fill="var(--critical)" fontSize="8" fontFamily="var(--font-mono)">1.2:1 contrast</text>
      </svg>
    ),
    after: (
      <svg viewBox="0 0 200 60" className="w-full h-full">
        <rect x="0" y="0" width="200" height="60" rx="8" fill="var(--bg-overlay)" />
        <rect x="40" y="18" width="120" height="24" rx="6" fill="var(--border-subtle)" opacity="0.45" strokeDasharray="4,3" stroke="var(--border-default)" strokeWidth="1" />
        <text x="100" y="34" textAnchor="middle" fill="var(--text-tertiary)" fontSize="10" fontFamily="var(--font-sans)" opacity="0.5">Submit</text>
        <line x1="56" y1="30" x2="144" y2="30" stroke="var(--text-tertiary)" strokeWidth="0.5" opacity="0.3" />
        <text x="100" y="52" textAnchor="middle" fill="var(--accent)" fontSize="8" fontFamily="var(--font-mono)">4.8:1 contrast</text>
      </svg>
    ),
  },
  "ISS-002": {
    label: "KanbanColumn drop zone width",
    before: (
      <svg viewBox="0 0 200 80" className="w-full h-full">
        <rect x="0" y="0" width="200" height="80" rx="8" fill="var(--bg-overlay)" />
        <rect x="10" y="8" width="56" height="64" rx="4" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1" opacity="0.8" />
        <rect x="16" y="14" width="44" height="10" rx="2" fill="var(--border-default)" opacity="0.5" />
        <rect x="16" y="28" width="44" height="10" rx="2" fill="var(--border-default)" opacity="0.4" />
        <rect x="70" y="8" width="2" height="64" fill="var(--critical)" opacity="0.6" />
        <text x="71" y="78" textAnchor="middle" fill="var(--critical)" fontSize="7" fontFamily="var(--font-mono)">4px</text>
        <rect x="76" y="8" width="56" height="64" rx="4" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1" opacity="0.8" />
        <rect x="82" y="14" width="44" height="10" rx="2" fill="var(--border-default)" opacity="0.5" />
        <rect x="136" y="8" width="2" height="64" fill="var(--critical)" opacity="0.6" />
        <rect x="142" y="8" width="56" height="64" rx="4" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1" opacity="0.8" />
        <rect x="148" y="14" width="44" height="10" rx="2" fill="var(--border-default)" opacity="0.5" />
      </svg>
    ),
    after: (
      <svg viewBox="0 0 200 80" className="w-full h-full">
        <rect x="0" y="0" width="200" height="80" rx="8" fill="var(--bg-overlay)" />
        <rect x="10" y="8" width="50" height="64" rx="4" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1" opacity="0.8" />
        <rect x="16" y="14" width="38" height="10" rx="2" fill="var(--border-default)" opacity="0.5" />
        <rect x="16" y="28" width="38" height="10" rx="2" fill="var(--border-default)" opacity="0.4" />
        <rect x="62" y="8" width="20" height="64" rx="2" fill="var(--accent)" opacity="0.08" stroke="var(--accent)" strokeWidth="1" strokeDasharray="4,3" strokeOpacity="0.4" />
        <text x="72" y="78" textAnchor="middle" fill="var(--accent)" fontSize="7" fontFamily="var(--font-mono)">24px</text>
        <rect x="84" y="8" width="50" height="64" rx="4" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1" opacity="0.8" />
        <rect x="90" y="14" width="38" height="10" rx="2" fill="var(--border-default)" opacity="0.5" />
        <rect x="136" y="8" width="20" height="64" rx="2" fill="var(--accent)" opacity="0.08" stroke="var(--accent)" strokeWidth="1" strokeDasharray="4,3" strokeOpacity="0.4" />
        <rect x="158" y="8" width="40" height="64" rx="4" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1" opacity="0.8" />
        <rect x="162" y="14" width="32" height="10" rx="2" fill="var(--border-default)" opacity="0.5" />
      </svg>
    ),
  },
  "ISS-003": {
    label: "DatePicker dismiss zone boundary",
    before: (
      <svg viewBox="0 0 200 80" className="w-full h-full">
        <rect x="0" y="0" width="200" height="80" rx="8" fill="var(--bg-overlay)" />
        <rect x="40" y="4" width="120" height="72" rx="6" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1" />
        <rect x="48" y="10" width="16" height="12" rx="2" fill="var(--critical)" opacity="0.3" stroke="var(--critical)" strokeWidth="0.5" strokeOpacity="0.6" />
        <text x="56" y="19" textAnchor="middle" fill="var(--critical)" fontSize="7" fontFamily="var(--font-sans)">◀</text>
        <rect x="68" y="10" width="64" height="12" rx="2" fill="var(--border-subtle)" opacity="0.5" />
        <text x="100" y="19" textAnchor="middle" fill="var(--text-secondary)" fontSize="8" fontFamily="var(--font-sans)">March 2026</text>
        <rect x="136" y="10" width="16" height="12" rx="2" fill="var(--critical)" opacity="0.3" stroke="var(--critical)" strokeWidth="0.5" strokeOpacity="0.6" />
        <text x="144" y="19" textAnchor="middle" fill="var(--critical)" fontSize="7" fontFamily="var(--font-sans)">▶</text>
        {[0, 1, 2, 3].map((row) => [0, 1, 2, 3, 4, 5, 6].map((col) => (
          <rect key={`${row}-${col}`} x={48 + col * 15} y={28 + row * 12} width="12" height="9" rx="1.5" fill="var(--border-default)" opacity="0.3" />
        )))}
        <rect x="0" y="0" width="200" height="80" rx="8" fill="none" stroke="var(--critical)" strokeWidth="1.5" strokeDasharray="4,3" opacity="0.5" />
        <text x="100" y="78" textAnchor="middle" fill="var(--critical)" fontSize="7" fontFamily="var(--font-mono)">click = dismiss</text>
      </svg>
    ),
    after: (
      <svg viewBox="0 0 200 80" className="w-full h-full">
        <rect x="0" y="0" width="200" height="80" rx="8" fill="var(--bg-overlay)" />
        <rect x="40" y="4" width="120" height="72" rx="6" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1" />
        <rect x="48" y="10" width="16" height="12" rx="2" fill="var(--accent)" opacity="0.15" stroke="var(--accent)" strokeWidth="0.5" strokeOpacity="0.5" />
        <text x="56" y="19" textAnchor="middle" fill="var(--accent)" fontSize="7" fontFamily="var(--font-sans)">◀</text>
        <rect x="68" y="10" width="64" height="12" rx="2" fill="var(--border-subtle)" opacity="0.5" />
        <text x="100" y="19" textAnchor="middle" fill="var(--text-secondary)" fontSize="8" fontFamily="var(--font-sans)">March 2026</text>
        <rect x="136" y="10" width="16" height="12" rx="2" fill="var(--accent)" opacity="0.15" stroke="var(--accent)" strokeWidth="0.5" strokeOpacity="0.5" />
        <text x="144" y="19" textAnchor="middle" fill="var(--accent)" fontSize="7" fontFamily="var(--font-sans)">▶</text>
        {[0, 1, 2, 3].map((row) => [0, 1, 2, 3, 4, 5, 6].map((col) => (
          <rect key={`${row}-${col}`} x={48 + col * 15} y={28 + row * 12} width="12" height="9" rx="1.5" fill="var(--border-default)" opacity="0.3" />
        )))}
        <rect x="40" y="4" width="120" height="18" rx="4" fill="none" stroke="var(--accent)" strokeWidth="1" strokeDasharray="4,3" opacity="0.5" />
        <text x="100" y="78" textAnchor="middle" fill="var(--accent)" fontSize="7" fontFamily="var(--font-mono)">stopPropagation</text>
      </svg>
    ),
  },
};

const fixSuggestions: Record<string, { current: string; recommended: string; wcagNote?: string }> = {
  "ISS-001": {
    current: `/* Current */\n--button-disabled-opacity: 0.95\n--button-disabled-bg: #2A2A3A`,
    recommended: `/* Recommended */\n--button-disabled-opacity: 0.45\n--button-disabled-bg: #1C1C28\n--button-disabled-cursor: not-allowed\n--button-disabled-border: 1px dashed var(--border-default)`,
    wcagNote: "WCAG 1.4.3 compliance: Contrast ratio improved from 1.2:1 to 4.8:1",
  },
  "ISS-002": {
    current: `/* Current */\n--drop-zone-width: 4px\n--drop-zone-padding: 0`,
    recommended: `/* Recommended */\n--drop-zone-width: 4px\n--drop-zone-padding: 12px\n--drop-zone-highlight: var(--accent-dim)\n--drop-zone-active-border: 2px dashed var(--accent)`,
  },
  "ISS-003": {
    current: `/* Current */\nbackdrop.onClick = () => closePicker()\nmonthNav.onClick = (e) => navigateMonth(e)`,
    recommended: `/* Recommended */\nbackdrop.onClick = () => closePicker()\nmonthNav.onClick = (e) => {\n  e.stopPropagation()\n  navigateMonth(e)\n}`,
  },
};

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

function formatSessionTime(timestamp: string): string {
  const date = new Date(timestamp);
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function IssueDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [isLoading, setIsLoading] = useState(true);
  const [showFix, setShowFix] = useState(false);
  const [showAfter, setShowAfter] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 600);
    return () => clearTimeout(timer);
  }, []);

  const issue = issuesData.find((i) => i.id === id);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-4 w-[160px]" />
        <Skeleton className="h-8 w-[400px]" />
        <Skeleton className="h-[250px] w-full" variant="card" />
        <Skeleton className="h-[200px] w-full" variant="card" />
        <Skeleton className="h-[300px] w-full" variant="card" />
      </div>
    );
  }

  if (!issue) {
    return (
      <PageTransition>
        <div className="flex flex-col items-center justify-center py-20">
          <p className="text-[16px] text-text-secondary mb-4">Issue not found</p>
          <Link href="/issues" className="text-[14px] text-accent hover:underline">Back to Issues</Link>
        </div>
      </PageTransition>
    );
  }

  const sevColor = getSeverityColor(issue.severity);
  const sevBg = getSeverityBg(issue.severity);
  const wireframePage = wireframePages[issue.page];

  const issueForXRay = issue.position ? [{
    id: issue.id,
    title: issue.title,
    severity: issue.severity,
    component: issue.component,
    affectedUsers: issue.affectedUsers,
    position: issue.position as { x: number; y: number },
  }] : [];

  const relatedIssues = issuesData.filter(
    (i) => i.id !== issue.id && ((issue.relatedIssueIds as string[]).includes(i.id) || i.page === issue.page || i.component === issue.component)
  ).slice(0, 3);

  const relevantSessions = sessionsData
    .filter((s) => s.issuesEncountered.includes(issue.id))
    .slice(0, 3);

  const fix = fixSuggestions[issue.id];
  const hasFix = issue.fixAvailable && fix;

  return (
    <PageTransition>
      <div className="space-y-8 max-w-[900px]">
        {/* Back + Breadcrumb */}
        <div className="space-y-2">
          <Link href="/issues" className="inline-flex items-center gap-1.5 text-[14px] text-text-secondary hover:text-accent transition-colors" style={{ transitionDuration: "var(--duration-micro)" }}>
            <ArrowLeft className="w-4 h-4" /> Back to Issues
          </Link>
          <div className="flex items-center gap-2 text-[12px] text-text-tertiary">
            <Link href="/issues" className="hover:text-text-secondary transition-colors">Issues</Link>
            <span>/</span>
            <span className="text-text-secondary truncate">{issue.title}</span>
          </div>
        </div>

        {/* Issue Header */}
        <div className="space-y-4">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="inline-flex items-center px-3 py-1 rounded-[var(--radius-sm)] text-[13px] font-semibold uppercase tracking-wider" style={{ color: sevColor, background: sevBg }}>
              {issue.severity}
            </span>
            {issue.wcagRelated && issue.wcagCriteria && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-sm)] text-[12px] font-medium bg-info-dim text-info">
                <Shield className="w-3 h-3" /> WCAG {issue.wcagCriteria}
              </span>
            )}
            <span className="inline-flex items-center px-2.5 py-1 rounded-[var(--radius-sm)] text-[12px] font-medium capitalize" style={{
              color: issue.status === "open" ? "var(--warning)" : issue.status === "resolved" ? "var(--accent)" : "var(--info)",
              background: issue.status === "open" ? "var(--warning-dim)" : issue.status === "resolved" ? "var(--accent-dim)" : "var(--info-dim)",
            }}>
              {issue.status}
            </span>
          </div>

          <h1 className="text-[24px] font-semibold text-text-primary leading-snug">{issue.title}</h1>

          <div className="flex flex-wrap items-center gap-4 text-[13px] text-text-secondary">
            <span>{issue.page}</span>
            <span className="text-text-tertiary">&middot;</span>
            <span className="font-mono text-text-primary">{issue.component}</span>
            <span className="text-text-tertiary">&middot;</span>
            <span className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-text-tertiary" />
              {formatNumber(issue.affectedUsers)} users affected
            </span>
            <span className="text-text-tertiary">&middot;</span>
            <span className="flex items-center gap-1 font-mono font-medium" style={{ color: issue.trend > 0 ? "var(--critical)" : issue.trend < 0 ? "var(--accent)" : "var(--text-tertiary)" }}>
              {issue.trend > 0 ? <TrendingUp className="w-3.5 h-3.5" /> : issue.trend < 0 ? <TrendingDown className="w-3.5 h-3.5" /> : null}
              {issue.trend > 0 ? "+" : ""}{issue.trend}%
            </span>
            <span className="text-text-tertiary">&middot;</span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-text-tertiary" />
              First detected {formatDate(issue.firstDetected)}
            </span>
          </div>
        </div>

        {/* Visual Context — Zoomed View */}
        {wireframePage && issue.position && (
          <div className="space-y-4">
            <h2 className="text-[18px] font-semibold text-text-primary">Visual Context</h2>
            <div className="bg-bg-card border border-border-subtle rounded-[var(--radius-lg)] overflow-hidden">
              <div className="h-[220px] overflow-hidden relative">
                <div
                  style={{
                    transform: "scale(2)",
                    transformOrigin: `${issue.position.x}% ${issue.position.y}%`,
                    width: "100%",
                    height: "100%",
                  }}
                >
                  <PageXRay
                    page={wireframePage}
                    issues={issueForXRay}
                    showControls={false}
                    compact
                    className="h-full"
                  />
                </div>
                {/* Vignette overlay */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: "radial-gradient(ellipse 60% 60% at 50% 50%, transparent 40%, var(--bg-card) 100%)",
                    opacity: 0.35,
                  }}
                />
              </div>
              {/* Annotation bar */}
              <div className="px-5 py-3 border-t border-border-subtle flex items-center gap-3">
                <span className="text-[12px] font-mono font-semibold text-text-primary">{issue.component}</span>
                <span className="text-text-tertiary">&middot;</span>
                <span className="text-[12px] text-text-secondary">{issue.page}</span>
                {issue.wcagRelated && issue.wcagCriteria && (
                  <>
                    <span className="text-text-tertiary">&middot;</span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-info">
                      <Shield className="w-3 h-3" /> WCAG {issue.wcagCriteria}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* What users experience */}
            {issue.userBehavior && issue.userBehavior.length > 0 && (
              <div>
                <p className="text-[13px] font-semibold text-text-secondary mb-3">What users experience</p>
                <div className="space-y-2">
                  {issue.userBehavior.map((behavior, i) => {
                    const Icon = behaviorIcons[behavior.icon] || MousePointer;
                    return (
                      <div key={i} className="flex items-start gap-3 text-[13px]">
                        <Icon className="w-4 h-4 text-text-tertiary flex-shrink-0 mt-0.5" />
                        <span className="text-text-secondary">{behavior.text}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Frustration Signals */}
            {issue.frustrationSignals && Object.keys(issue.frustrationSignals).length > 0 && (
              <div>
                <p className="text-[13px] font-semibold text-text-secondary mb-3">Frustration Signals</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {issue.frustrationSignals.rageClicks !== undefined && (
                    <div className="bg-bg-card border border-border-subtle rounded-[var(--radius-md)] p-3 text-center">
                      <MousePointer className="w-4 h-4 text-critical mx-auto mb-1.5" />
                      <p className="text-[16px] font-semibold font-mono text-text-primary">{formatNumber(issue.frustrationSignals.rageClicks)}</p>
                      <p className="text-[10px] text-text-tertiary uppercase tracking-wider mt-0.5">Rage Clicks</p>
                    </div>
                  )}
                  {issue.frustrationSignals.deadClicks !== undefined && (
                    <div className="bg-bg-card border border-border-subtle rounded-[var(--radius-md)] p-3 text-center">
                      <MousePointer className="w-4 h-4 text-warning mx-auto mb-1.5" />
                      <p className="text-[16px] font-semibold font-mono text-text-primary">{formatNumber(issue.frustrationSignals.deadClicks)}</p>
                      <p className="text-[10px] text-text-tertiary uppercase tracking-wider mt-0.5">Dead Clicks</p>
                    </div>
                  )}
                  {issue.frustrationSignals.uTurns !== undefined && (
                    <div className="bg-bg-card border border-border-subtle rounded-[var(--radius-md)] p-3 text-center">
                      <Undo2 className="w-4 h-4 text-info mx-auto mb-1.5" />
                      <p className="text-[16px] font-semibold font-mono text-text-primary">{formatNumber(issue.frustrationSignals.uTurns)}</p>
                      <p className="text-[10px] text-text-tertiary uppercase tracking-wider mt-0.5">U-turns</p>
                    </div>
                  )}
                  {issue.frustrationSignals.scrollBouncing !== undefined && (
                    <div className="bg-bg-card border border-border-subtle rounded-[var(--radius-md)] p-3 text-center">
                      <ArrowLeft className="w-4 h-4 text-text-tertiary mx-auto mb-1.5 rotate-90" />
                      <p className="text-[16px] font-semibold font-mono text-text-primary">{formatNumber(issue.frustrationSignals.scrollBouncing)}</p>
                      <p className="text-[10px] text-text-tertiary uppercase tracking-wider mt-0.5">Scroll Bouncing</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* AI Diagnosis */}
        <div
          className="rounded-[var(--radius-lg)] p-6 relative"
          style={{ background: "var(--accent-dim)", borderLeft: "3px solid var(--accent)" }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-accent" />
              <span className="text-[13px] font-semibold text-accent uppercase tracking-wider">AI Diagnosis</span>
            </div>
            {issue.confidence && (
              <span
                className="inline-flex items-center px-2 py-0.5 rounded-[var(--radius-sm)] text-[10px] font-semibold uppercase tracking-wider"
                style={{
                  color: issue.confidence === "high" ? "var(--accent)" : "var(--warning)",
                  background: issue.confidence === "high" ? "var(--accent-dim)" : "var(--warning-dim)",
                }}
              >
                Confidence: {issue.confidence}
              </span>
            )}
          </div>
          <p className="text-[15px] text-text-primary leading-[1.7]">{issue.diagnosis}</p>
          {issue.uxPrinciple && (
            <div className="mt-4">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-sm)] text-[11px] font-medium" style={{ color: "var(--info)", background: "var(--info-dim)" }}>
                <BookOpen className="w-3 h-3" />
                Related principle: {issue.uxPrinciple}
              </span>
            </div>
          )}
        </div>

        {/* Recommendations */}
        <div className="space-y-4">
          <h2 className="text-[18px] font-semibold text-text-primary">Recommended Actions</h2>
          <div className="space-y-3">
            {issue.recommendation.map((rec, i) => (
              <div key={i} className="flex gap-4 bg-bg-card border border-border-subtle rounded-[var(--radius-md)] p-4">
                <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-[13px] font-semibold" style={{ background: "var(--accent-dim)", color: "var(--accent)" }}>
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] text-text-primary leading-relaxed">{rec}</p>
                  <span
                    className="inline-flex items-center mt-2 px-2 py-0.5 rounded-[var(--radius-sm)] text-[10px] font-semibold"
                    style={difficultyColors[difficultyTags[i % difficultyTags.length]]}
                  >
                    {difficultyTags[i % difficultyTags.length]}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Estimated Impact */}
          <div className="rounded-[var(--radius-md)] p-4" style={{ background: "var(--accent-dim)", borderLeft: "3px solid var(--accent)" }}>
            <p className="text-[13px] font-semibold text-accent mb-1">Estimated Impact</p>
            <p className="text-[14px] text-text-primary">{issue.estimatedImpact}</p>
          </div>
        </div>

        {/* AI Fix Suggestion */}
        <div
          className="rounded-[var(--radius-lg)] p-6 border border-border-subtle"
          style={{
            background: "linear-gradient(135deg, var(--bg-card) 0%, var(--accent-dim) 100%)",
          }}
        >
          <div className="flex items-center gap-3 mb-3">
            <Wand2 className="w-5 h-5 text-accent" />
            <h3 className="text-[16px] font-semibold text-text-primary">AI Fix Suggestion</h3>
          </div>
          <p className="text-[13px] text-text-secondary mb-4">
            Pulse can generate implementation-ready fixes for your design system
          </p>

          {hasFix ? (
            <>
              <button
                onClick={() => setShowFix(!showFix)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-md)] text-[14px] font-semibold cursor-pointer transition-all"
                style={{
                  background: "var(--accent)",
                  color: "var(--bg-app)",
                  transitionDuration: "var(--duration-micro)",
                }}
              >
                <Wand2 className="w-4 h-4" />
                {showFix ? "Hide Fix" : `Generate Fix for ${issue.component}`}
              </button>

              {showFix && (
                <div
                  className="mt-4 space-y-4"
                  style={{ animation: "expand-in 400ms cubic-bezier(0.22, 1, 0.36, 1) forwards" }}
                >
                  <p className="text-[13px] font-semibold text-text-primary">
                    Suggested changes to {issue.component} component:
                  </p>
                  <div className="rounded-[var(--radius-md)] overflow-hidden border border-border-subtle">
                    <pre className="text-[12px] font-mono leading-[1.7] p-4 overflow-x-auto" style={{ background: "var(--bg-overlay)", color: "var(--text-secondary)" }}>
                      {fix.current}{"\n\n"}{fix.recommended}
                    </pre>
                  </div>
                  {/* Before/After Visual */}
                  {beforeAfterVisuals[issue.id] && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-[12px] font-semibold text-text-secondary">Visual Preview</p>
                        <div className="flex items-center bg-bg-card rounded-[var(--radius-sm)] border border-border-subtle p-0.5 gap-0.5">
                          <button
                            onClick={() => setShowAfter(false)}
                            className={`px-2.5 py-1 rounded-[var(--radius-sm)] text-[11px] font-medium transition-all cursor-pointer ${
                              !showAfter ? "bg-critical-dim text-critical" : "text-text-tertiary hover:text-text-secondary"
                            }`}
                            style={{ transitionDuration: "var(--duration-micro)" }}
                          >
                            Before
                          </button>
                          <button
                            onClick={() => setShowAfter(true)}
                            className={`px-2.5 py-1 rounded-[var(--radius-sm)] text-[11px] font-medium transition-all cursor-pointer ${
                              showAfter ? "bg-accent-dim text-accent" : "text-text-tertiary hover:text-text-secondary"
                            }`}
                            style={{ transitionDuration: "var(--duration-micro)" }}
                          >
                            After
                          </button>
                        </div>
                      </div>
                      <div
                        className="rounded-[var(--radius-md)] overflow-hidden border p-4"
                        style={{
                          borderColor: showAfter ? "var(--accent)" : "var(--critical)",
                          borderWidth: "1px",
                          background: "var(--bg-app)",
                        }}
                      >
                        <div className="max-w-[280px] mx-auto">
                          {showAfter ? beforeAfterVisuals[issue.id].after : beforeAfterVisuals[issue.id].before}
                        </div>
                        <p className="text-[10px] text-text-tertiary text-center mt-2">
                          {beforeAfterVisuals[issue.id].label} — {showAfter ? "Recommended" : "Current"}
                        </p>
                      </div>
                    </div>
                  )}

                  {fix.wcagNote && (
                    <p className="text-[13px] text-accent font-medium flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5" />
                      {fix.wcagNote}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-sm)] text-[12px] font-medium bg-bg-hover text-text-secondary hover:text-text-primary transition-colors cursor-pointer" style={{ transitionDuration: "var(--duration-micro)" }}>
                      <Copy className="w-3 h-3" /> Copy to Figma
                    </button>
                    <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-sm)] text-[12px] font-medium bg-bg-hover text-text-secondary hover:text-text-primary transition-colors cursor-pointer" style={{ transitionDuration: "var(--duration-micro)" }}>
                      <Download className="w-3 h-3" /> Export as Token
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-md)] text-[13px] font-medium text-text-tertiary border border-border-subtle">
              Available for components with token definitions
            </div>
          )}
        </div>

        {/* Session Evidence */}
        {relevantSessions.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-[18px] font-semibold text-text-primary">Session Evidence</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {relevantSessions.map((session) => (
                <div
                  key={session.id}
                  className="bg-bg-card border border-border-subtle rounded-[var(--radius-md)] overflow-hidden group cursor-pointer hover:border-border-default transition-colors"
                  style={{ transitionDuration: "var(--duration-micro)" }}
                >
                  <div className="aspect-video flex items-center justify-center relative" style={{ background: "var(--bg-overlay)" }}>
                    {wireframePage && (
                      <div className="absolute inset-0 opacity-[0.08]">
                        <PageXRay page={wireframePage} issues={[]} showControls={false} compact className="h-full" />
                      </div>
                    )}
                    <div className="w-10 h-10 rounded-full bg-bg-card/80 flex items-center justify-center group-hover:bg-accent/20 transition-colors z-10">
                      <Play className="w-4 h-4 text-text-secondary group-hover:text-accent transition-colors" fill="currentColor" />
                    </div>
                    <span className="absolute bottom-2 right-2 bg-bg-app/80 text-text-secondary text-[11px] font-mono px-1.5 py-0.5 rounded z-10">
                      {formatDuration(session.duration)}
                    </span>
                    {issue.position && (
                      <div
                        className="absolute w-2 h-2 rounded-full z-10"
                        style={{
                          left: `${issue.position.x}%`,
                          top: `${issue.position.y}%`,
                          background: "var(--critical)",
                          boxShadow: "0 0 4px var(--critical)",
                        }}
                      />
                    )}
                  </div>
                  <div className="p-3">
                    <p className="text-[12px] text-text-secondary">{formatSessionTime(session.timestamp)}</p>
                    <div className="flex items-center gap-2 mt-1 text-[11px] text-text-tertiary">
                      <span>{session.page}</span>
                      <span>&middot;</span>
                      <span>{session.frustrationSignals} frustration signals</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Related Issues */}
        {relatedIssues.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-[18px] font-semibold text-text-primary">Related Issues</h2>
            <div className="space-y-2">
              {relatedIssues.map((related) => {
                const relSevColor = getSeverityColor(related.severity);
                const relSevBg = getSeverityBg(related.severity);
                return (
                  <Link
                    key={related.id}
                    href={`/issues/${related.id}`}
                    className="flex items-center gap-3 bg-bg-card border border-border-subtle rounded-[var(--radius-md)] px-4 py-3 hover:bg-bg-hover hover:border-border-default transition-all group"
                    style={{ transitionDuration: "var(--duration-micro)" }}
                  >
                    <span className="inline-flex items-center px-2 py-0.5 rounded-[var(--radius-sm)] text-[10px] font-semibold uppercase tracking-wider flex-shrink-0" style={{ color: relSevColor, background: relSevBg }}>
                      {related.severity}
                    </span>
                    <span className="text-[13px] font-medium text-text-primary truncate group-hover:text-accent transition-colors flex-1">{related.title}</span>
                    <span className="text-[12px] font-mono text-text-tertiary flex-shrink-0">{related.component}</span>
                    <span className="text-[12px] font-mono font-medium flex-shrink-0" style={{ color: related.trend > 0 ? "var(--critical)" : related.trend < 0 ? "var(--accent)" : "var(--text-tertiary)" }}>
                      {related.trend > 0 ? "+" : ""}{related.trend}%
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
