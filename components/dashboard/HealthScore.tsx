"use client";

import { useEffect, useRef, useState } from "react";
import { getScoreColor } from "@/lib/utils";

interface HealthScoreProps {
  score: number;
  delta: number;
}

export function HealthScore({ score, delta }: HealthScoreProps) {
  const [displayScore, setDisplayScore] = useState(0);
  const [mounted, setMounted] = useState(false);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    setMounted(true);
    const start = performance.now();
    const duration = 800;

    function animate(now: number) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(eased * score));

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      }
    }

    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [score]);

  const color = getScoreColor(score);
  const circumference = 2 * Math.PI * 54;
  const strokeDashoffset = circumference * (1 - (mounted ? displayScore / 100 : 0));

  return (
    <div className="bg-bg-card border border-border-subtle rounded-[var(--radius-lg)] p-6 flex flex-col items-center justify-center h-full gap-4">
      {/* Animated Ring */}
      <div className="relative w-[120px] h-[120px] flex-shrink-0">
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full -rotate-90"
        >
          <circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth="8"
          />
          <circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            style={{
              transition: "stroke-dashoffset 800ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="text-[36px] font-bold leading-none tabular-nums font-mono"
            style={{ color }}
          >
            {displayScore}
          </span>
          <span className="text-[11px] text-text-tertiary mt-1 uppercase tracking-wider">
            Health
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="text-center">
        <h2 className="text-[16px] font-semibold text-text-primary">
          UX Health Score
        </h2>
        <div className="flex items-center justify-center gap-1.5 mt-2">
          <span
            className="text-[14px] font-semibold font-mono"
            style={{ color: delta >= 0 ? "var(--accent)" : "var(--critical)" }}
          >
            {delta >= 0 ? "+" : ""}
            {delta}
          </span>
          <span className="text-[13px] text-text-tertiary">over period</span>
        </div>
      </div>
    </div>
  );
}
