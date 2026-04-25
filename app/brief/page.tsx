"use client";

import { useState, useEffect } from "react";
import {
  TrendingUp,
  TrendingDown,
  Copy,
  Share2,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { PageTransition } from "@/components/layout/PageTransition";
import { Skeleton } from "@/components/ui/Skeleton";
import { PageXRay } from "@/components/wireframes";
import { getScoreColor } from "@/lib/utils";
import briefData from "@/data/weekly-brief.json";
import issuesData from "@/data/issues.json";

function MiniHealthRing({ score, size = 40 }: { score: number; size?: number }) {
  const color = getScoreColor(score);
  const r = (size - 6) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - score / 100);

  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--border-subtle)"
          strokeWidth="3"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold font-mono"
        style={{ color }}
      >
        {score}
      </span>
    </div>
  );
}

export default function BriefPage() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 600);
    return () => clearTimeout(timer);
  }, []);

  const brief = briefData[0]; // Most recent brief

  if (isLoading) {
    return (
      <div className="max-w-[720px] mx-auto space-y-6">
        <Skeleton className="h-8 w-[240px]" />
        <Skeleton className="h-[600px] w-full" variant="card" />
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="max-w-[720px] mx-auto">
        <div className="bg-bg-card border border-border-subtle rounded-[var(--radius-lg)] p-10">
          {/* Header */}
          <div className="text-center mb-10">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-accent" />
              <span className="text-[12px] font-semibold text-accent uppercase tracking-wider">
                AI-Generated Report
              </span>
            </div>
            <h1 className="text-[28px] font-semibold text-text-primary mb-2">
              Weekly UX Brief
            </h1>
            <p className="text-[15px] text-text-secondary">
              Week of {brief.weekOf}
            </p>
            <div className="flex items-center justify-center gap-3 mt-4">
              <span
                className="text-[24px] font-bold font-mono"
                style={{ color: getScoreColor(brief.overallScore) }}
              >
                {brief.overallScore}
              </span>
              <span
                className="text-[14px] font-semibold font-mono flex items-center gap-1"
                style={{
                  color: brief.delta >= 0 ? "var(--accent)" : "var(--critical)",
                }}
              >
                {brief.delta >= 0 ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                {brief.delta >= 0 ? "+" : ""}
                {brief.delta} from last week
              </span>
            </div>
          </div>

          <hr className="border-border-subtle mb-8" />

          {/* Executive Summary */}
          <div className="mb-10">
            <h2 className="text-[16px] font-semibold text-text-primary mb-3">
              Executive Summary
            </h2>
            <p className="text-[15px] text-text-secondary leading-[1.8]">
              Onboarding continues to be our biggest friction point, with submit button and
              validation issues compounding the new-user experience. Task Board stability is
              threatened by the date picker dismissal bug, which worsened 15% this week.
              Overall UX health is trending up for the third consecutive week, reaching{" "}
              {brief.overallScore} — driven by improvements on Team Members and Dashboard pages.
            </p>
          </div>

          {/* What Improved */}
          <div className="mb-10">
            <div className="flex items-center gap-2 mb-4">
              <ArrowUpRight className="w-4 h-4 text-accent" />
              <h2 className="text-[16px] font-semibold text-text-primary">
                What Improved
              </h2>
            </div>
            <div className="space-y-4">
              {brief.improved.map((item, i) => (
                <div
                  key={i}
                  className="rounded-[var(--radius-md)] p-4"
                  style={{ borderLeft: "3px solid var(--accent)" }}
                >
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <h3 className="text-[14px] font-semibold text-text-primary">
                      {item.title}
                    </h3>
                    <span className="text-[12px] font-mono text-accent whitespace-nowrap flex-shrink-0">
                      {item.metric}
                    </span>
                  </div>
                  <p className="text-[14px] text-text-secondary leading-[1.7]">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* What Degraded */}
          <div className="mb-10">
            <div className="flex items-center gap-2 mb-4">
              <ArrowDownRight className="w-4 h-4 text-critical" />
              <h2 className="text-[16px] font-semibold text-text-primary">
                What Degraded
              </h2>
            </div>
            <div className="space-y-4">
              {brief.degraded.map((item, i) => (
                <div
                  key={i}
                  className="rounded-[var(--radius-md)] p-4"
                  style={{ borderLeft: "3px solid var(--critical)" }}
                >
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <h3 className="text-[14px] font-semibold text-text-primary">
                      {item.title}
                    </h3>
                    <span className="text-[12px] font-mono text-critical whitespace-nowrap flex-shrink-0">
                      {item.metric}
                    </span>
                  </div>
                  <p className="text-[14px] text-text-secondary leading-[1.7]">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Visual Highlight */}
          <div className="mb-10">
            <h2 className="text-[16px] font-semibold text-text-primary mb-4">
              Visual Highlight
            </h2>
            <div className="rounded-[var(--radius-lg)] overflow-hidden border border-border-subtle">
              <div className="h-[200px]">
                <PageXRay
                  page="Onboarding"
                  issues={issuesData
                    .filter((i) => i.page === "Onboarding" && i.status !== "resolved" && i.position)
                    .map((i) => ({
                      id: i.id,
                      title: i.title,
                      severity: i.severity,
                      component: i.component,
                      affectedUsers: i.affectedUsers,
                      position: i.position as { x: number; y: number },
                    }))}
                  showControls={false}
                  compact
                  className="h-full"
                />
              </div>
              <div className="px-4 py-2.5 border-t border-border-subtle">
                <p className="text-[12px] text-text-secondary">
                  Onboarding page — 3 new issues detected this week
                </p>
              </div>
            </div>
          </div>

          {/* Top Priority */}
          <div className="mb-10">
            <h2 className="text-[16px] font-semibold text-text-primary mb-4">
              Top Priority for Next Sprint
            </h2>
            <div
              className="rounded-[var(--radius-lg)] p-6"
              style={{
                background: "var(--accent-dim)",
                border: "1px solid var(--accent-mid)",
              }}
            >
              <h3 className="text-[15px] font-semibold text-text-primary mb-2">
                {brief.topPriority.title}
              </h3>
              <p className="text-[14px] text-text-secondary leading-[1.7] mb-4">
                {brief.topPriority.detail}
              </p>
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-accent" />
                <p className="text-[13px] font-medium text-accent">
                  {brief.topPriority.estimatedImpact}
                </p>
              </div>
            </div>
          </div>

          {/* Component Spotlight */}
          <div className="mb-10">
            <h2 className="text-[16px] font-semibold text-text-primary mb-4">
              Component Spotlight
            </h2>
            <div className="bg-bg-hover rounded-[var(--radius-md)] p-5">
              <div className="flex items-center gap-4 mb-3">
                <MiniHealthRing score={brief.componentSpotlight.health} />
                <div>
                  <p className="text-[14px] font-mono font-semibold text-text-primary">
                    {brief.componentSpotlight.name}
                  </p>
                  <p className="text-[12px] text-text-secondary">
                    {brief.componentSpotlight.issueCount} open issue{brief.componentSpotlight.issueCount !== 1 ? "s" : ""}
                  </p>
                </div>
              </div>
              <p className="text-[14px] text-text-secondary leading-[1.7]">
                {brief.componentSpotlight.detail}
              </p>
            </div>
          </div>

          <hr className="border-border-subtle mb-6" />

          {/* Footer */}
          <div className="flex items-center justify-between">
            <p className="text-[12px] text-text-tertiary">
              Generated by Pulse · AI UX Intelligence
            </p>
            <div className="flex items-center gap-2">
              <button className="flex items-center gap-1.5 px-3 py-1.5 bg-bg-hover rounded-[var(--radius-md)] text-[12px] font-medium text-text-secondary hover:text-text-primary hover:bg-bg-overlay transition-colors cursor-pointer"
                style={{ transitionDuration: "var(--duration-micro)" }}
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Link
              </button>
              <button className="flex items-center gap-1.5 px-3 py-1.5 bg-accent-dim rounded-[var(--radius-md)] text-[12px] font-medium text-accent hover:bg-accent-mid transition-colors cursor-pointer"
                style={{ transitionDuration: "var(--duration-micro)" }}
              >
                <Share2 className="w-3.5 h-3.5" />
                Share Report
              </button>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
