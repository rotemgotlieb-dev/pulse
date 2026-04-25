"use client";

export function SettingsWireframe() {
  return (
    <svg viewBox="0 0 640 360" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
      {/* Top bar */}
      <rect x="0" y="0" width="640" height="40" fill="var(--bg-overlay)" opacity="0.75" />
      <rect x="16" y="14" width="80" height="12" rx="3" fill="var(--border-default)" opacity="0.85" />

      {/* Sidebar nav */}
      <rect x="0" y="40" width="160" height="320" fill="var(--bg-overlay)" opacity="0.4" />
      {/* Nav items */}
      <rect x="16" y="60" width="128" height="24" rx="4" fill="var(--accent)" opacity="0.4" />
      <rect x="28" y="69" width="60" height="6" rx="2" fill="var(--accent)" opacity="0.9" />

      <rect x="28" y="100" width="70" height="6" rx="2" fill="var(--border-default)" opacity="0.9" />
      <rect x="28" y="124" width="90" height="6" rx="2" fill="var(--border-default)" opacity="0.9" />
      <rect x="28" y="148" width="50" height="6" rx="2" fill="var(--border-default)" opacity="0.9" />
      <rect x="28" y="172" width="80" height="6" rx="2" fill="var(--border-default)" opacity="0.9" />

      {/* Main settings area */}
      <g>
        {/* Section heading */}
        <rect x="184" y="60" width="120" height="12" rx="3" fill="var(--border-default)" opacity="0.85" />
        <rect x="184" y="78" width="240" height="6" rx="2" fill="var(--border-subtle)" opacity="0.9" />

        {/* Toggle row 1 */}
        <rect x="184" y="104" width="420" height="36" rx="6" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.9" />
        <rect x="200" y="116" width="140" height="6" rx="2" fill="var(--border-default)" opacity="0.85" />
        <rect x="200" y="126" width="200" height="5" rx="2" fill="var(--border-subtle)" opacity="0.75" />
        {/* Toggle switch ON */}
        <rect x="568" y="112" width="24" height="14" rx="7" fill="var(--accent)" opacity="0.4" />
        <circle cx="586" cy="119" r="5" fill="var(--accent)" opacity="0.9" />

        {/* Toggle row 2 */}
        <rect x="184" y="150" width="420" height="36" rx="6" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.9" />
        <rect x="200" y="162" width="160" height="6" rx="2" fill="var(--border-default)" opacity="0.85" />
        <rect x="200" y="172" width="180" height="5" rx="2" fill="var(--border-subtle)" opacity="0.75" />
        {/* Toggle switch OFF */}
        <rect x="568" y="158" width="24" height="14" rx="7" fill="var(--border-default)" opacity="0.75" />
        <circle cx="574" cy="165" r="5" fill="var(--text-tertiary)" opacity="0.6" />

        {/* Dropdown setting */}
        <rect x="184" y="196" width="420" height="36" rx="6" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.9" />
        <rect x="200" y="208" width="100" height="6" rx="2" fill="var(--border-default)" opacity="0.85" />
        <rect x="480" y="206" width="100" height="20" rx="4" fill="var(--bg-hover)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.85" />
        <rect x="490" y="214" width="50" height="5" rx="2" fill="var(--border-default)" opacity="0.9" />

        {/* Text input setting */}
        <rect x="184" y="242" width="420" height="36" rx="6" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.9" />
        <rect x="200" y="254" width="80" height="6" rx="2" fill="var(--border-default)" opacity="0.85" />
        <rect x="400" y="250" width="180" height="20" rx="4" fill="var(--bg-hover)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.85" />
        <rect x="410" y="258" width="80" height="5" rx="2" fill="var(--border-subtle)" opacity="0.75" />

        {/* Toggle row 3 */}
        <rect x="184" y="288" width="420" height="36" rx="6" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.9" />
        <rect x="200" y="300" width="180" height="6" rx="2" fill="var(--border-default)" opacity="0.85" />
        <rect x="200" y="310" width="220" height="5" rx="2" fill="var(--border-subtle)" opacity="0.75" />
        {/* Toggle switch ON */}
        <rect x="568" y="296" width="24" height="14" rx="7" fill="var(--accent)" opacity="0.4" />
        <circle cx="586" cy="303" r="5" fill="var(--accent)" opacity="0.9" />
      </g>
    </svg>
  );
}
