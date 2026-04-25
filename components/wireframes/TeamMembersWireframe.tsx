"use client";

export function TeamMembersWireframe() {
  return (
    <svg viewBox="0 0 640 360" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
      {/* Top nav */}
      <rect x="0" y="0" width="640" height="40" fill="var(--bg-overlay)" opacity="0.9" />
      <rect x="16" y="14" width="60" height="12" rx="3" fill="var(--border-default)" opacity="0.9" />
      <circle cx="610" cy="20" r="10" fill="var(--border-default)" opacity="0.75" />

      {/* Page heading */}
      <rect x="16" y="56" width="120" height="14" rx="3" fill="var(--border-default)" opacity="0.9" />

      {/* Search bar + invite button */}
      <rect x="16" y="82" width="240" height="24" rx="6" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.9" />
      <circle cx="30" cy="94" r="4" fill="var(--text-tertiary)" opacity="0.4" />
      <rect x="40" y="90" width="80" height="6" rx="2" fill="var(--border-subtle)" opacity="0.4" />

      {/* Invite button */}
      <rect x="540" y="82" width="84" height="24" rx="6" fill="var(--accent)" opacity="0.5" stroke="var(--accent)" strokeWidth="1.5" strokeOpacity="0.4" />
      <rect x="558" y="90" width="48" height="6" rx="2" fill="var(--accent)" opacity="0.75" />

      {/* Member cards grid: 3 cols x 3 rows */}
      {[0, 1, 2].map((row) =>
        [0, 1, 2].map((col) => {
          const x = 16 + col * 208;
          const y = 120 + row * 68;
          const nameWidth = 60 + ((row * 3 + col) % 4) * 15;
          const roleWidth = 40 + ((row * 3 + col) % 3) * 12;
          return (
            <g key={`${row}-${col}`}>
              <rect x={x} y={y} width="196" height="58" rx="8" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.85" />
              {/* Avatar */}
              <circle cx={x + 26} cy={y + 24} r="14" fill="var(--border-default)" opacity="0.9" />
              {/* Name */}
              <rect x={x + 48} y={y + 14} width={nameWidth} height="7" rx="2" fill="var(--border-default)" opacity="0.85" />
              {/* Role */}
              <rect x={x + 48} y={y + 28} width={roleWidth} height="5" rx="2" fill="var(--border-subtle)" opacity="0.9" />
              {/* Status indicator */}
              <circle
                cx={x + 48 + nameWidth + 10}
                cy={y + 18}
                r="3"
                fill={(row * 3 + col) % 3 === 0 ? "var(--accent)" : (row * 3 + col) % 3 === 1 ? "var(--warning)" : "var(--border-default)"}
                opacity="0.9"
              />
              {/* Action dot */}
              <rect x={x + 172} y={y + 22} width="12" height="12" rx="3" fill="var(--bg-hover)" opacity="0.75" />
            </g>
          );
        })
      )}

      {/* Teams section */}
      <rect x="16" y="330" width="50" height="8" rx="2" fill="var(--text-tertiary)" opacity="0.6" />
      {/* Team pills */}
      <rect x="80" y="326" width="60" height="16" rx="8" fill="var(--accent)" opacity="0.4" stroke="var(--accent)" strokeWidth="1.5" strokeOpacity="0.3" />
      <rect x="90" y="331" width="40" height="6" rx="2" fill="var(--accent)" opacity="0.75" />

      <rect x="150" y="326" width="70" height="16" rx="8" fill="var(--info)" opacity="0.4" stroke="var(--info)" strokeWidth="1.5" strokeOpacity="0.3" />
      <rect x="160" y="331" width="50" height="6" rx="2" fill="var(--info)" opacity="0.75" />

      <rect x="230" y="326" width="55" height="16" rx="8" fill="var(--warning)" opacity="0.4" stroke="var(--warning)" strokeWidth="1.5" strokeOpacity="0.3" />
      <rect x="240" y="331" width="35" height="6" rx="2" fill="var(--warning)" opacity="0.75" />

      <rect x="295" y="326" width="65" height="16" rx="8" fill="var(--border-default)" opacity="0.45" />
      <rect x="305" y="331" width="45" height="6" rx="2" fill="var(--border-default)" opacity="0.75" />
    </svg>
  );
}
