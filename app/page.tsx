"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import {
  LineChart,
  Line,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { PageTransition } from "@/components/layout/PageTransition";
import { CommandBar } from "@/components/layout/CommandBar";
import { PageXRay, type WireframePage, type ViewMode } from "@/components/wireframes";
import { IssueCard } from "@/components/dashboard/IssueCard";
import { UserFlowDiagram } from "@/components/dashboard/UserFlowDiagram";
import { Skeleton } from "@/components/ui/Skeleton";
import { getScoreColor, formatNumber } from "@/lib/utils";
import healthData from "@/data/ux-health-scores.json";
import issuesData from "@/data/issues.json";

const TARGET_SCORE = 85;

const availablePages: WireframePage[] = ["Task Board", "Onboarding", "Settings", "Dashboard", "Project View", "Team Members"];

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-[44px] w-full" variant="card" />
      <Skeleton className="h-[400px] w-full" variant="card" />
      <div className="grid grid-cols-3 gap-4">
        <Skeleton className="h-[140px]" variant="card" />
        <Skeleton className="h-[140px]" variant="card" />
        <Skeleton className="h-[140px]" variant="card" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Skeleton className="h-[280px] lg:col-span-2" variant="card" />
        <Skeleton className="h-[280px] lg:col-span-3" variant="card" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [activePage, setActivePage] = useState<WireframePage>("Task Board");
  const [viewMode, setViewMode] = useState<ViewMode>("heatmap");

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 600);
    return () => clearTimeout(timer);
  }, []);

  const overall = healthData.overall;
  const filteredOverall = overall.slice(-30);
  const currentScore = filteredOverall[filteredOverall.length - 1].score;
  const firstScore = filteredOverall[0].score;
  const delta = currentScore - firstScore;

  const pages = useMemo(() =>
    Object.entries(healthData.pages).map(([name, trend]) => ({
      name,
      score: trend[trend.length - 1].score,
      trend,
    })).sort((a, b) => a.score - b.score),
    []
  );

  const openIssues = issuesData.filter((i) => i.status === "open");

  const severityOrder: Record<string, number> = {
    critical: 0, high: 1, medium: 2, low: 3,
  };

  const topIssues = [...openIssues]
    .sort((a, b) =>
      (severityOrder[a.severity] ?? 4) - (severityOrder[b.severity] ?? 4) ||
      b.affectedUsers - a.affectedUsers
    )
    .slice(0, 4);

  const pagesMonitored = Object.keys(healthData.pages).length;
  const usersAffected = openIssues.reduce((sum, i) => sum + i.affectedUsers, 0);

  const pageIssues = useMemo(() =>
    issuesData
      .filter((i) => i.page === activePage && i.status !== "resolved" && i.position)
      .map((i) => ({
        id: i.id,
        title: i.title,
        severity: i.severity,
        component: i.component,
        affectedUsers: i.affectedUsers,
        position: i.position as { x: number; y: number },
      })),
    [activePage]
  );

  const issueBreakdown = useMemo(() => {
    const filtered = issuesData.filter((i) => i.page === activePage && i.status !== "resolved");
    const counts: Record<string, number> = {};
    filtered.forEach((i) => {
      counts[i.severity] = (counts[i.severity] || 0) + 1;
    });
    return counts;
  }, [activePage]);

  const activePageData = useMemo(() => {
    const pd = pages.find((p) => p.name === activePage);
    if (!pd) return null;
    const trend = pd.trend.slice(-30);
    const score = trend[trend.length - 1].score;
    const firstPageScore = trend[0].score;
    return { trend, score, delta: score - firstPageScore };
  }, [activePage, pages]);

  const statusLabel = currentScore >= 85
    ? { text: "On Track", color: "var(--accent)" }
    : currentScore >= 70
      ? { text: "Needs Attention", color: "var(--warning)" }
      : { text: "Critical", color: "var(--critical)" };

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <PageTransition>
      <div className="space-y-6">
        {/* Row 0: Command Bar */}
        <CommandBar onPageSelect={(name) => {
          if (availablePages.includes(name as WireframePage)) {
            setActivePage(name as WireframePage);
          }
        }} />

        {/* Row 1: Page X-Ray Hero */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="bg-bg-card border border-border-subtle rounded-[var(--radius-lg)] overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle">
              <div>
                <h2 className="text-[16px] font-semibold text-text-primary">Page X-Ray</h2>
                <p className="text-[12px] text-text-secondary mt-0.5">AI-detected issues on your live pages</p>
              </div>
            </div>

            <div className="flex flex-col lg:flex-row">
              <div className="flex-1 p-4 min-h-[340px]">
                <div
                  key={activePage}
                  style={{ animation: "wireframe-fade-in 200ms ease-out" }}
                  className="h-full"
                >
                  <PageXRay
                    page={activePage}
                    issues={pageIssues}
                    viewMode={viewMode}
                    onViewModeChange={setViewMode}
                    className="h-full"
                  />
                </div>
              </div>

              <div className="lg:w-[240px] border-t lg:border-t-0 lg:border-l border-border-subtle p-4 flex flex-col gap-4">
                <div>
                  <p className="text-[10px] font-semibold text-text-tertiary uppercase tracking-wider mb-2">Pages</p>
                  <div className="space-y-0.5">
                    {availablePages.map((pageName) => {
                      const pageData = pages.find((p) => p.name === pageName);
                      const score = pageData?.score ?? 0;
                      const isActive = activePage === pageName;
                      return (
                        <button
                          key={pageName}
                          onClick={() => setActivePage(pageName)}
                          className={`w-full flex items-center gap-2 px-3 py-2 rounded-[var(--radius-sm)] text-left transition-all cursor-pointer group ${
                            isActive ? "bg-accent-dim border-l-2" : "hover:bg-bg-hover"
                          }`}
                          style={{
                            borderLeftColor: isActive ? "var(--accent)" : "transparent",
                            transitionDuration: "var(--duration-micro)",
                          }}
                        >
                          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: getScoreColor(score) }} />
                          <span className={`text-[12px] flex-1 ${isActive ? "text-accent font-medium" : "text-text-secondary"}`}>{pageName}</span>
                          <span className="text-[11px] font-mono font-medium" style={{ color: getScoreColor(score) }}>{score}</span>
                          <ChevronRight className={`w-3 h-3 text-text-tertiary flex-shrink-0 transition-opacity ${isActive ? "opacity-100 text-accent" : "opacity-0 group-hover:opacity-100"}`} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-semibold text-text-tertiary uppercase tracking-wider mb-2">Issues on {activePage}</p>
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    {issueBreakdown.critical && (
                      <span className="px-2 py-0.5 rounded-[var(--radius-sm)]" style={{ color: "var(--critical)", background: "var(--critical-dim)" }}>
                        {issueBreakdown.critical} critical
                      </span>
                    )}
                    {issueBreakdown.high && (
                      <span className="px-2 py-0.5 rounded-[var(--radius-sm)]" style={{ color: "var(--warning)", background: "var(--warning-dim)" }}>
                        {issueBreakdown.high} high
                      </span>
                    )}
                    {issueBreakdown.medium && (
                      <span className="px-2 py-0.5 rounded-[var(--radius-sm)]" style={{ color: "var(--info)", background: "var(--info-dim)" }}>
                        {issueBreakdown.medium} medium
                      </span>
                    )}
                    {issueBreakdown.low && (
                      <span className="px-2 py-0.5 rounded-[var(--radius-sm)]" style={{ color: "var(--text-tertiary)", background: "rgba(85,85,106,0.1)" }}>
                        {issueBreakdown.low} low
                      </span>
                    )}
                  </div>
                </div>

                {/* Page Health Trend sparkline */}
                {activePageData && (
                  <div>
                    <p className="text-[10px] text-text-tertiary mb-1">30-day trend</p>
                    <div className="h-[48px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={activePageData.trend} margin={{ top: 2, right: 2, bottom: 0, left: 2 }}>
                          <ReferenceLine y={TARGET_SCORE} stroke="var(--text-tertiary)" strokeDasharray="3 3" strokeOpacity={0.3} />
                          <Line type="monotone" dataKey="score" stroke={getScoreColor(activePageData.score)} strokeWidth={1.5} dot={false} animationDuration={400} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[12px] font-mono font-semibold" style={{ color: getScoreColor(activePageData.score) }}>
                        {activePageData.score}
                      </span>
                      <span className="text-[11px] font-mono" style={{ color: activePageData.delta >= 0 ? "var(--accent)" : "var(--critical)" }}>
                        {activePageData.delta >= 0 ? "+" : ""}{activePageData.delta}
                      </span>
                    </div>
                  </div>
                )}

                <Link
                  href={`/issues?page=${encodeURIComponent(activePage)}`}
                  className="text-[12px] text-accent hover:underline mt-auto"
                >
                  View all {activePage} issues &rarr;
                </Link>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Row 2: Compact Metrics */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          {/* Card 1: Health Score */}
          <div className="bg-bg-card border border-border-subtle rounded-[var(--radius-lg)] p-5 flex items-center gap-4">
            <div className="relative w-[64px] h-[64px] flex-shrink-0">
              <svg viewBox="0 0 64 64" className="w-full h-full -rotate-90">
                <circle cx="32" cy="32" r="28" fill="none" stroke="var(--border-subtle)" strokeWidth="6" />
                <circle
                  cx="32" cy="32" r="28" fill="none"
                  stroke={getScoreColor(currentScore)}
                  strokeWidth="6" strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 28}
                  strokeDashoffset={2 * Math.PI * 28 * (1 - currentScore / 100)}
                  style={{ transition: "stroke-dashoffset 800ms cubic-bezier(0.22, 1, 0.36, 1)" }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[18px] font-bold font-mono leading-none" style={{ color: getScoreColor(currentScore) }}>{currentScore}</span>
                <span className="text-[7px] text-text-tertiary uppercase tracking-wider mt-0.5">Health</span>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[13px] font-semibold font-mono" style={{ color: delta >= 0 ? "var(--accent)" : "var(--critical)" }}>
                {delta >= 0 ? "+" : ""}{delta} this period
              </span>
              <div className="mt-1">
                <span
                  className="inline-flex items-center px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] font-semibold"
                  style={{ color: statusLabel.color, background: `color-mix(in srgb, ${statusLabel.color} 10%, transparent)` }}
                >
                  {statusLabel.text}
                </span>
              </div>
              <p className="text-[11px] text-text-tertiary mt-1.5">Team target: {TARGET_SCORE}</p>
            </div>
          </div>

          {/* Card 2: Health Trend */}
          <div className="bg-bg-card border border-border-subtle rounded-[var(--radius-lg)] p-5">
            <div className="h-[68px] mb-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={filteredOverall} margin={{ top: 4, right: 4, bottom: 0, left: 4 }}>
                  <ReferenceLine
                    y={TARGET_SCORE}
                    stroke="var(--text-tertiary)"
                    strokeDasharray="3 3"
                    strokeOpacity={0.4}
                    label={{ value: "target", position: "right", fill: "var(--text-tertiary)", fontSize: 9 }}
                  />
                  <Line type="monotone" dataKey="score" stroke="var(--accent)" strokeWidth={2} dot={false} animationDuration={600} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-text-tertiary">30-day trend</span>
              <span className="text-[12px] font-mono font-semibold" style={{ color: delta >= 0 ? "var(--accent)" : "var(--critical)" }}>
                {delta >= 0 ? "+" : ""}{delta}
              </span>
            </div>
          </div>

          {/* Card 3: Quick Stats */}
          <div className="bg-bg-card border border-border-subtle rounded-[var(--radius-lg)] p-5 flex flex-col justify-center gap-3">
            <div className="flex items-center gap-3">
              <span className="text-[20px] font-mono font-semibold text-text-primary leading-none">{pagesMonitored}</span>
              <span className="text-[12px] text-text-secondary">Pages Monitored</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-[6px] h-[6px] rounded-full flex-shrink-0" style={{ background: openIssues.length > 10 ? "var(--warning)" : "var(--accent)" }} />
              <span className="text-[20px] font-mono font-semibold leading-none" style={{ color: openIssues.length > 10 ? "var(--warning)" : "var(--text-primary)" }}>
                {openIssues.length}
              </span>
              <span className="text-[12px] text-text-secondary">Open Issues</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[20px] font-mono font-semibold text-text-primary leading-none">{formatNumber(usersAffected)}</span>
              <span className="text-[12px] text-text-secondary flex items-center gap-2">
                Users Affected
                <svg width="40" height="16" className="flex-shrink-0">
                  <polyline points="0,12 6,10 12,14 18,8 24,11 30,6 36,9 40,4" fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
                </svg>
              </span>
            </div>
          </div>
        </motion.div>

        {/* Row 2.5: User Journey Flow */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: 0.12 }}
        >
          <UserFlowDiagram
            activePage={activePage}
            onPageSelect={(page) => setActivePage(page)}
          />
        </motion.div>

        {/* Row 3: Page Scores + Top Issues */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
          className="grid grid-cols-1 lg:grid-cols-5 gap-6"
        >
          <div className="lg:col-span-2">
            <div className="bg-bg-card border border-border-subtle rounded-[var(--radius-lg)] p-6">
              <h3 className="text-[16px] font-semibold text-text-primary mb-4">Page Scores</h3>
              <div className="space-y-1">
                {pages.map((page) => {
                  const color = getScoreColor(page.score);
                  const lastScores = page.trend.slice(-7).map((d) => d.score);
                  const isActive = activePage === page.name;
                  const sparkW = 60, sparkH = 24;
                  const min = Math.min(...lastScores);
                  const max = Math.max(...lastScores);
                  const range = max - min || 1;
                  const points = lastScores.map((v, i) => `${(i / (lastScores.length - 1)) * sparkW},${sparkH - ((v - min) / range) * sparkH}`).join(" ");

                  return (
                    <button
                      key={page.name}
                      onClick={() => {
                        if (availablePages.includes(page.name as WireframePage)) {
                          setActivePage(page.name as WireframePage);
                        }
                      }}
                      className={`w-full flex items-center gap-4 px-3 py-3 rounded-[var(--radius-md)] transition-all text-left cursor-pointer group ${isActive ? "bg-accent-dim" : "hover:bg-bg-hover"}`}
                      style={{ transitionDuration: "var(--duration-micro)" }}
                    >
                      <span className={`text-[14px] font-medium w-[120px] truncate transition-colors ${isActive ? "text-accent" : "text-text-primary"}`}>{page.name}</span>
                      <div className="flex-1 h-2 rounded-full bg-border-subtle overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${page.score}%`, background: color, opacity: 0.8 }} />
                      </div>
                      <svg width={sparkW} height={sparkH} className="flex-shrink-0">
                        <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
                      </svg>
                      <span className="text-[14px] font-semibold font-mono w-[36px] text-right" style={{ color }}>{page.score}</span>
                      <ChevronRight className={`w-3.5 h-3.5 text-text-tertiary flex-shrink-0 transition-opacity ${isActive ? "opacity-100 text-accent" : "opacity-0 group-hover:opacity-100"}`} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-[16px] font-semibold text-text-primary mb-4">Top Issues</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {topIssues.map((issue) => (
                <IssueCard key={issue.id} issue={issue} />
              ))}
            </div>
            <Link href="/issues" className="inline-block mt-4 text-[14px] text-text-secondary hover:text-accent transition-colors" style={{ transitionDuration: "var(--duration-micro)" }}>
              View all {issuesData.length} issues &rarr;
            </Link>
          </div>
        </motion.div>
      </div>
    </PageTransition>
  );
}
