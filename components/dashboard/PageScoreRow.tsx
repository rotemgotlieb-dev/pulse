"use client";

import { getScoreColor } from "@/lib/utils";
import Link from "next/link";

interface PageScore {
  name: string;
  score: number;
  trend: Array<{ date: string; score: number }>;
}

interface PageScoreRowProps {
  pages: PageScore[];
}

function MiniSparkline({
  data,
  color,
}: {
  data: number[];
  color: string;
}) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const w = 60;
  const h = 24;

  const points = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - ((v - min) / range) * h;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg width={w} height={h} className="flex-shrink-0">
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PageScoreRow({ pages }: PageScoreRowProps) {
  return (
    <div className="bg-bg-card border border-border-subtle rounded-[16px] p-6">
      <h3 className="text-[16px] font-semibold text-text-primary mb-4">
        Page Scores
      </h3>
      <div className="space-y-1">
        {pages.map((page) => {
          const color = getScoreColor(page.score);
          const lastScores = page.trend.slice(-7).map((d) => d.score);
          return (
            <Link
              key={page.name}
              href={`/issues?page=${encodeURIComponent(page.name)}`}
              className="flex items-center gap-4 px-3 py-3 rounded-[10px] hover:bg-bg-hover transition-colors group"
              style={{ transitionDuration: "var(--duration-micro)" }}
            >
              <span className="text-[14px] font-medium text-text-primary w-[140px] truncate group-hover:text-accent transition-colors">
                {page.name}
              </span>

              {/* Score bar */}
              <div className="flex-1 h-2 rounded-full bg-border-subtle overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${page.score}%`,
                    background: color,
                    opacity: 0.8,
                  }}
                />
              </div>

              {/* Sparkline */}
              <MiniSparkline data={lastScores} color={color} />

              {/* Score */}
              <span
                className="text-[14px] font-semibold font-mono w-[36px] text-right"
                style={{ color }}
              >
                {page.score}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
