"use client";

import Link from "next/link";
import { TrendingUp, TrendingDown, Users } from "lucide-react";
import { formatNumber, getSeverityColor, getSeverityBg } from "@/lib/utils";

interface Issue {
  id: string;
  title: string;
  severity: string;
  page: string;
  component: string;
  affectedUsers: number;
  trend: number;
}

interface IssueCardProps {
  issue: Issue;
}

export function IssueCard({ issue }: IssueCardProps) {
  const severityColor = getSeverityColor(issue.severity);
  const severityBg = getSeverityBg(issue.severity);

  return (
    <Link
      href={`/issues/${issue.id}`}
      className="block bg-bg-card border border-border-subtle rounded-[10px] p-4 hover:border-border-default hover:bg-bg-hover transition-all group"
      style={{
        transitionDuration: "var(--duration-micro)",
        borderLeft: `3px solid ${severityColor}`,
      }}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <span
            className="inline-flex items-center px-2 py-0.5 rounded-[6px] text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: severityColor, background: severityBg }}
          >
            {issue.severity}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {issue.trend > 0 ? (
            <TrendingUp className="w-3.5 h-3.5 text-critical" />
          ) : (
            <TrendingDown className="w-3.5 h-3.5 text-accent" />
          )}
          <span
            className="text-[12px] font-mono font-medium"
            style={{
              color: issue.trend > 0 ? "var(--critical)" : "var(--accent)",
            }}
          >
            {issue.trend > 0 ? "+" : ""}
            {issue.trend}%
          </span>
        </div>
      </div>

      {/* Title */}
      <h4 className="text-[14px] font-medium text-text-primary mb-2 leading-snug group-hover:text-accent transition-colors">
        {issue.title}
      </h4>

      {/* Meta */}
      <div className="flex items-center gap-3 text-[12px] text-text-tertiary">
        <span className="text-text-secondary font-mono">{issue.component}</span>
        <span>·</span>
        <span>{issue.page}</span>
        <span>·</span>
        <span className="flex items-center gap-1">
          <Users className="w-3 h-3" />
          {formatNumber(issue.affectedUsers)}
        </span>
      </div>
    </Link>
  );
}
