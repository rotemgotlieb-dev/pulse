"use client";

import clsx from "clsx";

interface DateRangeSelectorProps {
  value: string;
  onChange: (value: string) => void;
}

const options = [
  { label: "7d", value: "7d" },
  { label: "30d", value: "30d" },
  { label: "90d", value: "90d" },
];

export function DateRangeSelector({ value, onChange }: DateRangeSelectorProps) {
  return (
    <div className="flex items-center bg-bg-card border border-border-subtle rounded-[10px] p-1 gap-0.5">
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={clsx(
            "px-3 py-1.5 rounded-[6px] text-[13px] font-medium transition-all cursor-pointer",
            value === opt.value
              ? "bg-accent-dim text-accent"
              : "text-text-secondary hover:text-text-primary hover:bg-bg-hover"
          )}
          style={{ transitionDuration: "var(--duration-micro)" }}
        >
          Last {opt.label}
        </button>
      ))}
    </div>
  );
}
