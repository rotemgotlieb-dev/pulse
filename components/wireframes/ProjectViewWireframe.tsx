"use client";

export function ProjectViewWireframe() {
  return (
    <svg viewBox="0 0 640 360" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
      {/* Top nav */}
      <rect x="0" y="0" width="640" height="40" fill="var(--bg-overlay)" opacity="0.9" />
      <rect x="16" y="14" width="60" height="12" rx="3" fill="var(--border-default)" opacity="0.9" />
      {/* Breadcrumb */}
      <rect x="90" y="16" width="40" height="8" rx="2" fill="var(--border-default)" opacity="0.4" />
      <rect x="138" y="16" width="6" height="8" rx="1" fill="var(--text-tertiary)" opacity="0.45" />
      <rect x="152" y="16" width="60" height="8" rx="2" fill="var(--border-default)" opacity="0.75" />

      {/* Project title bar */}
      <rect x="16" y="52" width="200" height="14" rx="3" fill="var(--border-default)" opacity="0.9" />
      {/* Status badge */}
      <rect x="226" y="53" width="50" height="12" rx="6" fill="var(--accent)" opacity="0.2" stroke="var(--accent)" strokeWidth="1.5" strokeOpacity="0.4" />
      <rect x="236" y="57" width="30" height="4" rx="1" fill="var(--accent)" opacity="0.75" />
      {/* Avatar */}
      <circle cx="610" cy="20" r="10" fill="var(--border-default)" opacity="0.75" />

      {/* Left sidebar: team member rows */}
      <rect x="16" y="82" width="140" height="266" rx="8" fill="var(--bg-overlay)" opacity="0.4" />
      <rect x="28" y="94" width="60" height="8" rx="2" fill="var(--text-tertiary)" opacity="0.6" />
      {/* Team rows */}
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <g key={i}>
          <circle cx="38" cy={122 + i * 32} r="8" fill="var(--border-default)" opacity="0.9" />
          <rect x="52" y={118 + i * 32} width={60 + (i % 3) * 15} height="6" rx="2" fill="var(--border-default)" opacity="0.9" />
        </g>
      ))}

      {/* Timeline area */}
      <rect x="168" y="82" width="460" height="226" rx="8" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.9" />

      {/* Time markers */}
      <rect x="184" y="94" width="30" height="6" rx="2" fill="var(--text-tertiary)" opacity="0.4" />
      <rect x="284" y="94" width="30" height="6" rx="2" fill="var(--text-tertiary)" opacity="0.4" />
      <rect x="384" y="94" width="30" height="6" rx="2" fill="var(--text-tertiary)" opacity="0.4" />
      <rect x="484" y="94" width="30" height="6" rx="2" fill="var(--text-tertiary)" opacity="0.4" />
      <rect x="574" y="94" width="30" height="6" rx="2" fill="var(--text-tertiary)" opacity="0.4" />

      {/* Grid lines */}
      {[0, 1, 2, 3, 4].map((i) => (
        <line key={i} x1={218 + i * 100} y1="108" x2={218 + i * 100} y2="300" stroke="var(--border-subtle)" strokeWidth="1.5" opacity="0.75" />
      ))}

      {/* Gantt bars */}
      <rect x="194" y="118" width="180" height="16" rx="4" fill="var(--accent)" opacity="0.5" stroke="var(--accent)" strokeWidth="1.5" strokeOpacity="0.3" />
      <rect x="204" y="122" width="60" height="8" rx="2" fill="var(--accent)" opacity="0.75" />

      <rect x="284" y="148" width="220" height="16" rx="4" fill="var(--info)" opacity="0.45" stroke="var(--info)" strokeWidth="1.5" strokeOpacity="0.3" />
      <rect x="294" y="152" width="70" height="8" rx="2" fill="var(--info)" opacity="0.75" />

      <rect x="194" y="178" width="120" height="16" rx="4" fill="var(--warning)" opacity="0.45" stroke="var(--warning)" strokeWidth="1.5" strokeOpacity="0.3" />
      <rect x="204" y="182" width="50" height="8" rx="2" fill="var(--warning)" opacity="0.75" />

      <rect x="334" y="208" width="160" height="16" rx="4" fill="var(--accent)" opacity="0.45" stroke="var(--accent)" strokeWidth="1.5" strokeOpacity="0.3" />
      <rect x="344" y="212" width="80" height="8" rx="2" fill="var(--accent)" opacity="0.75" />

      <rect x="234" y="238" width="200" height="16" rx="4" fill="var(--info)" opacity="0.45" stroke="var(--info)" strokeWidth="1.5" strokeOpacity="0.3" />
      <rect x="244" y="242" width="60" height="8" rx="2" fill="var(--info)" opacity="0.75" />

      <rect x="454" y="268" width="140" height="16" rx="4" fill="var(--critical)" opacity="0.4" stroke="var(--critical)" strokeWidth="1.5" strokeOpacity="0.3" />
      <rect x="464" y="272" width="55" height="8" rx="2" fill="var(--critical)" opacity="0.4" />

      {/* Right panel: detail card */}
      <rect x="168" y="318" width="460" height="30" rx="6" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.85" />
      <rect x="184" y="328" width="80" height="6" rx="2" fill="var(--border-default)" opacity="0.75" />
      <rect x="280" y="328" width="60" height="6" rx="2" fill="var(--border-subtle)" opacity="0.4" />
      <rect x="560" y="326" width="50" height="10" rx="4" fill="var(--accent)" opacity="0.15" />
    </svg>
  );
}
