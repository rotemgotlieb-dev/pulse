"use client";

import { ReactNode } from "react";

interface WireframeBaseProps {
  children: ReactNode;
  pageLabel: string;
  className?: string;
}

export function WireframeBase({ children, pageLabel, className = "" }: WireframeBaseProps) {
  return (
    <div
      className={`wireframe-container relative rounded-[var(--radius-lg)] overflow-hidden ${className}`}
      style={{
        background: "var(--bg-card)",
        backgroundImage: `
          repeating-linear-gradient(0deg, transparent, transparent 7px, color-mix(in srgb, var(--border-subtle) 40%, transparent) 7px, color-mix(in srgb, var(--border-subtle) 40%, transparent) 8px),
          repeating-linear-gradient(90deg, transparent, transparent 7px, color-mix(in srgb, var(--border-subtle) 40%, transparent) 7px, color-mix(in srgb, var(--border-subtle) 40%, transparent) 8px)
        `,
        boxShadow: "inset 0 1px 3px rgba(0,0,0,0.15)",
      }}
    >
      {/* Page label */}
      <div className="absolute top-3 left-3 z-10">
        <span className="text-[10px] font-mono text-text-tertiary opacity-70">
          Page: {pageLabel}
        </span>
      </div>

      {/* Zoom controls (visual only) */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1">
        <div className="w-5 h-5 rounded-[var(--radius-sm)] border border-border-subtle flex items-center justify-center text-[10px] text-text-tertiary bg-bg-card/60 select-none">
          +
        </div>
        <div className="w-5 h-5 rounded-[var(--radius-sm)] border border-border-subtle flex items-center justify-center text-[10px] text-text-tertiary bg-bg-card/60 select-none">
          &minus;
        </div>
      </div>

      {/* SVG content */}
      <div className="w-full h-full">
        {children}
      </div>
    </div>
  );
}
