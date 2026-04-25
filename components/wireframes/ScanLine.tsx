"use client";

import { useState, useEffect, useRef } from "react";

interface ScanLineProps {
  onComplete?: () => void;
}

export function ScanLine({ onComplete }: ScanLineProps) {
  const [isScanning, setIsScanning] = useState(true);
  const hasRun = useRef(false);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    const timer = setTimeout(() => {
      setIsScanning(false);
      onComplete?.();
    }, 1800);

    return () => clearTimeout(timer);
  }, [onComplete]);

  if (!isScanning) return null;

  return (
    <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden rounded-[var(--radius-lg)]">
      <div
        className="absolute left-0 right-0 h-[3px]"
        style={{
          background: `linear-gradient(90deg, transparent, var(--scan-line-color, var(--accent)), transparent)`,
          animation: "scan-sweep 1.5s ease-out forwards",
        }}
      />
      {/* Trail */}
      <div
        className="absolute left-0 right-0"
        style={{
          height: "40px",
          background: `linear-gradient(180deg, var(--scan-line-color, var(--accent)) 0%, transparent 100%)`,
          animation: "scan-sweep-trail 1.5s ease-out forwards",
        }}
      />
    </div>
  );
}
