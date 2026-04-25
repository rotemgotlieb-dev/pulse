"use client";

export function DashboardWireframe() {
  return (
    <svg viewBox="0 0 640 360" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
      {/* Top nav */}
      <rect x="0" y="0" width="640" height="40" fill="var(--bg-overlay)" opacity="0.75" />
      <rect x="16" y="14" width="60" height="12" rx="3" fill="var(--border-default)" opacity="0.9" />
      <circle cx="610" cy="20" r="10" fill="var(--border-default)" opacity="0.75" />

      {/* Stat cards row */}
      <g>
        <rect x="16" y="56" width="148" height="64" rx="8" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.9" />
        <rect x="30" y="68" width="40" height="6" rx="2" fill="var(--text-tertiary)" opacity="0.6" />
        <rect x="30" y="82" width="60" height="14" rx="3" fill="var(--border-default)" opacity="0.9" />
        <rect x="30" y="102" width="80" height="5" rx="2" fill="var(--border-subtle)" opacity="0.75" />

        <rect x="174" y="56" width="148" height="64" rx="8" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.9" />
        <rect x="188" y="68" width="50" height="6" rx="2" fill="var(--text-tertiary)" opacity="0.6" />
        <rect x="188" y="82" width="70" height="14" rx="3" fill="var(--border-default)" opacity="0.9" />
        <rect x="188" y="102" width="60" height="5" rx="2" fill="var(--border-subtle)" opacity="0.75" />

        <rect x="332" y="56" width="148" height="64" rx="8" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.9" />
        <rect x="346" y="68" width="60" height="6" rx="2" fill="var(--text-tertiary)" opacity="0.6" />
        <rect x="346" y="82" width="50" height="14" rx="3" fill="var(--border-default)" opacity="0.9" />
        <rect x="346" y="102" width="90" height="5" rx="2" fill="var(--border-subtle)" opacity="0.75" />

        <rect x="490" y="56" width="134" height="64" rx="8" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.9" />
        <rect x="504" y="68" width="45" height="6" rx="2" fill="var(--text-tertiary)" opacity="0.6" />
        <rect x="504" y="82" width="55" height="14" rx="3" fill="var(--border-default)" opacity="0.9" />
        <rect x="504" y="102" width="70" height="5" rx="2" fill="var(--border-subtle)" opacity="0.75" />
      </g>

      {/* Chart area */}
      <rect x="16" y="136" width="380" height="140" rx="8" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.9" />
      <rect x="30" y="150" width="80" height="8" rx="2" fill="var(--border-default)" opacity="0.6" />
      {/* Chart line */}
      <polyline
        points="40,240 80,230 120,235 160,220 200,225 240,210 280,215 320,200 360,205"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="1.5"
        opacity="0.75"
        strokeLinejoin="round"
      />
      {/* Chart area fill */}
      <polygon
        points="40,240 80,230 120,235 160,220 200,225 240,210 280,215 320,200 360,205 360,260 40,260"
        fill="var(--accent)"
        opacity="0.08"
      />

      {/* Activity list */}
      <rect x="410" y="136" width="214" height="140" rx="8" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.9" />
      <rect x="424" y="150" width="80" height="8" rx="2" fill="var(--border-default)" opacity="0.6" />
      {/* Activity items */}
      <circle cx="434" cy="176" r="6" fill="var(--border-default)" opacity="0.9" />
      <rect x="448" y="173" width="120" height="6" rx="2" fill="var(--border-default)" opacity="0.9" />
      <circle cx="434" cy="198" r="6" fill="var(--border-default)" opacity="0.9" />
      <rect x="448" y="195" width="140" height="6" rx="2" fill="var(--border-default)" opacity="0.9" />
      <circle cx="434" cy="220" r="6" fill="var(--border-default)" opacity="0.9" />
      <rect x="448" y="217" width="100" height="6" rx="2" fill="var(--border-default)" opacity="0.9" />
      <circle cx="434" cy="242" r="6" fill="var(--border-default)" opacity="0.9" />
      <rect x="448" y="239" width="130" height="6" rx="2" fill="var(--border-default)" opacity="0.9" />

      {/* Calendar widget */}
      <rect x="16" y="290" width="200" height="60" rx="8" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.9" />
      <rect x="30" y="302" width="60" height="6" rx="2" fill="var(--border-default)" opacity="0.6" />
      {/* Mini calendar grid */}
      <g opacity="0.75">
        {[0,1,2,3,4,5,6].map((col) =>
          [0,1].map((row) => (
            <rect key={`${col}-${row}`} x={30 + col * 22} y={316 + row * 14} width="16" height="10" rx="2" fill="var(--border-default)" />
          ))
        )}
      </g>

      {/* Notification badge area */}
      <rect x="560" y="8" width="24" height="24" rx="6" fill="var(--bg-hover)" opacity="0.75" />
      <circle cx="578" cy="12" r="4" fill="var(--critical)" opacity="0.4" />
    </svg>
  );
}
