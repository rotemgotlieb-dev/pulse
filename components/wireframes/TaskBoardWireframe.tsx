"use client";

export function TaskBoardWireframe() {
  return (
    <svg viewBox="0 0 640 360" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
      {/* Top nav bar */}
      <rect x="0" y="0" width="640" height="40" fill="var(--bg-overlay)" opacity="0.9" />
      {/* Logo placeholder */}
      <rect x="16" y="12" width="60" height="16" rx="3" fill="var(--border-default)" opacity="0.85" />
      {/* Search bar */}
      <rect x="200" y="10" width="240" height="20" rx="10" fill="var(--bg-hover)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.85" />
      <circle cx="212" cy="20" r="4" fill="var(--text-tertiary)" opacity="0.75" />
      {/* Avatar */}
      <circle cx="610" cy="20" r="10" fill="var(--border-default)" opacity="0.9" />

      {/* Sub header with filters */}
      <rect x="16" y="52" width="80" height="12" rx="2" fill="var(--border-default)" opacity="0.9" />
      <rect x="108" y="52" width="60" height="12" rx="2" fill="var(--border-default)" opacity="0.9" />
      <rect x="180" y="52" width="70" height="12" rx="2" fill="var(--border-default)" opacity="0.9" />

      {/* Column: To Do */}
      <g>
        <rect x="16" y="80" width="196" height="268" rx="8" fill="var(--bg-overlay)" opacity="0.75" />
        <rect x="28" y="92" width="50" height="10" rx="2" fill="var(--text-tertiary)" opacity="0.6" />
        <circle cx="90" cy="97" r="7" fill="var(--border-default)" opacity="0.75" />
        {/* Cards */}
        <rect x="28" y="114" width="172" height="56" rx="6" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="1.0" />
        <rect x="40" y="126" width="100" height="6" rx="2" fill="var(--border-default)" opacity="0.85" />
        <rect x="40" y="138" width="140" height="5" rx="2" fill="var(--border-subtle)" opacity="0.75" />
        <rect x="40" y="149" width="80" height="5" rx="2" fill="var(--border-subtle)" opacity="0.75" />
        <circle cx="184" cy="158" r="6" fill="var(--border-default)" opacity="0.9" />

        <rect x="28" y="180" width="172" height="56" rx="6" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="1.0" />
        <rect x="40" y="192" width="120" height="6" rx="2" fill="var(--border-default)" opacity="0.85" />
        <rect x="40" y="204" width="100" height="5" rx="2" fill="var(--border-subtle)" opacity="0.75" />
        <rect x="40" y="215" width="60" height="5" rx="2" fill="var(--border-subtle)" opacity="0.75" />

        <rect x="28" y="246" width="172" height="56" rx="6" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="1.0" />
        <rect x="40" y="258" width="80" height="6" rx="2" fill="var(--border-default)" opacity="0.85" />
        <rect x="40" y="270" width="130" height="5" rx="2" fill="var(--border-subtle)" opacity="0.75" />
        <rect x="40" y="281" width="90" height="5" rx="2" fill="var(--border-subtle)" opacity="0.75" />
      </g>

      {/* Column: In Progress */}
      <g>
        <rect x="222" y="80" width="196" height="268" rx="8" fill="var(--bg-overlay)" opacity="0.75" />
        <rect x="234" y="92" width="70" height="10" rx="2" fill="var(--text-tertiary)" opacity="0.6" />
        <circle cx="316" cy="97" r="7" fill="var(--accent)" opacity="0.75" />
        {/* Cards */}
        <rect x="234" y="114" width="172" height="56" rx="6" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="1.0" />
        <rect x="246" y="126" width="90" height="6" rx="2" fill="var(--border-default)" opacity="0.85" />
        <rect x="246" y="138" width="148" height="5" rx="2" fill="var(--border-subtle)" opacity="0.75" />
        <rect x="246" y="149" width="70" height="5" rx="2" fill="var(--border-subtle)" opacity="0.75" />
        {/* Date picker area */}
        <rect x="358" y="124" width="36" height="14" rx="3" fill="var(--bg-hover)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.85" />

        <rect x="234" y="180" width="172" height="56" rx="6" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="1.0" />
        <rect x="246" y="192" width="110" height="6" rx="2" fill="var(--border-default)" opacity="0.85" />
        <rect x="246" y="204" width="130" height="5" rx="2" fill="var(--border-subtle)" opacity="0.75" />
        {/* Small action buttons */}
        <rect x="360" y="218" width="14" height="14" rx="3" fill="var(--bg-hover)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.85" />
        <rect x="378" y="218" width="14" height="14" rx="3" fill="var(--bg-hover)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.85" />

        <rect x="234" y="246" width="172" height="56" rx="6" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="1.0" />
        <rect x="246" y="258" width="130" height="6" rx="2" fill="var(--border-default)" opacity="0.85" />
        <rect x="246" y="270" width="90" height="5" rx="2" fill="var(--border-subtle)" opacity="0.75" />
        {/* Priority label */}
        <rect x="246" y="283" width="30" height="8" rx="2" fill="var(--critical)" opacity="0.2" />
      </g>

      {/* Column: Done */}
      <g>
        <rect x="428" y="80" width="196" height="268" rx="8" fill="var(--bg-overlay)" opacity="0.75" />
        <rect x="440" y="92" width="40" height="10" rx="2" fill="var(--text-tertiary)" opacity="0.6" />
        <circle cx="492" cy="97" r="7" fill="var(--accent)" opacity="0.2" />
        {/* Cards */}
        <rect x="440" y="114" width="172" height="48" rx="6" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.85" />
        <rect x="452" y="126" width="100" height="6" rx="2" fill="var(--border-default)" opacity="0.9" />
        <rect x="452" y="138" width="80" height="5" rx="2" fill="var(--border-subtle)" opacity="0.75" />

        <rect x="440" y="172" width="172" height="48" rx="6" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.85" />
        <rect x="452" y="184" width="120" height="6" rx="2" fill="var(--border-default)" opacity="0.9" />
        <rect x="452" y="196" width="60" height="5" rx="2" fill="var(--border-subtle)" opacity="0.75" />
      </g>

      {/* Filter dropdown area */}
      <rect x="540" y="52" width="84" height="12" rx="2" fill="var(--border-default)" opacity="0.75" />

      {/* Floating action button */}
      <circle cx="600" cy="328" r="18" fill="var(--accent)" opacity="0.2" />
      <line x1="594" y1="328" x2="606" y2="328" stroke="var(--accent)" strokeWidth="1.5" opacity="0.75" />
      <line x1="600" y1="322" x2="600" y2="334" stroke="var(--accent)" strokeWidth="1.5" opacity="0.75" />
    </svg>
  );
}
