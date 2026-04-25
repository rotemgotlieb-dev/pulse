"use client";

import { formatNumber } from "@/lib/utils";
import { Monitor, AlertCircle, Users } from "lucide-react";

interface QuickStatsProps {
  pagesMonitored: number;
  openIssues: number;
  usersAffected: number;
}

function MiniBar({ values, max }: { values: number[]; max: number }) {
  return (
    <div className="flex items-end gap-[3px] h-[28px]">
      {values.map((v, i) => (
        <div
          key={i}
          className="w-[4px] rounded-full"
          style={{
            height: `${Math.max(20, (v / max) * 100)}%`,
            background: i === values.length - 1 ? "var(--accent)" : "var(--border-default)",
            opacity: 0.4 + (i / values.length) * 0.6,
          }}
        />
      ))}
    </div>
  );
}

function StatCard({
  value,
  label,
  icon: Icon,
  visual,
}: {
  value: string;
  label: string;
  icon: React.ElementType;
  visual: React.ReactNode;
}) {
  return (
    <div className="bg-bg-card border border-border-subtle rounded-[var(--radius-lg)] p-4 flex flex-col justify-between border-l-2 border-l-accent-dim">
      <div className="flex items-center justify-between mb-3">
        <Icon className="w-4 h-4 text-text-tertiary" strokeWidth={1.8} />
        {visual}
      </div>
      <div>
        <p className="font-mono text-[24px] font-semibold text-text-primary leading-none">
          {value}
        </p>
        <p className="text-[12px] text-text-secondary mt-1.5">{label}</p>
      </div>
    </div>
  );
}

export function QuickStats({ pagesMonitored, openIssues, usersAffected }: QuickStatsProps) {
  return (
    <div className="grid grid-cols-3 gap-3 h-full">
      <StatCard
        value={String(pagesMonitored)}
        label="Pages Monitored"
        icon={Monitor}
        visual={<MiniBar values={[3, 4, 5, 6, 6, 6, 6]} max={6} />}
      />
      <StatCard
        value={String(openIssues)}
        label="Open Issues"
        icon={AlertCircle}
        visual={<MiniBar values={[10, 12, 13, 14, 15, 16, 15]} max={18} />}
      />
      <StatCard
        value={formatNumber(usersAffected)}
        label="Users Affected"
        icon={Users}
        visual={<MiniBar values={[42, 48, 52, 55, 58, 60, 62]} max={70} />}
      />
    </div>
  );
}
