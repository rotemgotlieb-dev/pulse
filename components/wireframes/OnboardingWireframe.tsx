"use client";

export function OnboardingWireframe() {
  return (
    <svg viewBox="0 0 640 360" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
      {/* Background centered card */}
      <rect x="120" y="20" width="400" height="320" rx="12" fill="var(--bg-overlay)" opacity="0.75" />

      {/* Progress stepper */}
      <g>
        <circle cx="230" cy="50" r="10" fill="var(--accent)" opacity="0.75" />
        <text x="230" y="54" textAnchor="middle" fill="var(--accent)" fontSize="8" opacity="0.85">1</text>
        <line x1="240" y1="50" x2="290" y2="50" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.6" />
        <circle cx="300" cy="50" r="10" fill="var(--accent)" opacity="0.75" />
        <text x="300" y="54" textAnchor="middle" fill="var(--accent)" fontSize="8" opacity="0.85">2</text>
        <line x1="310" y1="50" x2="360" y2="50" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.6" />
        <circle cx="370" cy="50" r="10" stroke="var(--border-default)" strokeWidth="1.5" fill="none" opacity="0.6" />
        <text x="370" y="54" textAnchor="middle" fill="var(--text-tertiary)" fontSize="8" opacity="0.9">3</text>
        <line x1="380" y1="50" x2="400" y2="50" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.75" />
        <circle cx="410" cy="50" r="10" stroke="var(--border-default)" strokeWidth="1.5" fill="none" opacity="0.75" />
        <text x="410" y="54" textAnchor="middle" fill="var(--text-tertiary)" fontSize="8" opacity="0.6">4</text>
      </g>

      {/* Form heading */}
      <rect x="170" y="80" width="180" height="12" rx="3" fill="var(--border-default)" opacity="0.85" />
      <rect x="170" y="98" width="280" height="8" rx="2" fill="var(--border-subtle)" opacity="0.9" />

      {/* Name field */}
      <rect x="170" y="126" width="60" height="8" rx="2" fill="var(--text-tertiary)" opacity="0.9" />
      <rect x="170" y="140" width="300" height="28" rx="6" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.85" />
      <rect x="182" y="151" width="80" height="6" rx="2" fill="var(--border-subtle)" opacity="0.75" />

      {/* Email field */}
      <rect x="170" y="182" width="40" height="8" rx="2" fill="var(--text-tertiary)" opacity="0.9" />
      <rect x="170" y="196" width="300" height="28" rx="6" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.85" />
      <rect x="182" y="207" width="120" height="6" rx="2" fill="var(--border-subtle)" opacity="0.75" />

      {/* Role/team dropdown */}
      <rect x="170" y="238" width="80" height="8" rx="2" fill="var(--text-tertiary)" opacity="0.9" />
      <rect x="170" y="252" width="300" height="28" rx="6" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1.5" opacity="0.85" />
      <rect x="182" y="263" width="60" height="6" rx="2" fill="var(--border-subtle)" opacity="0.75" />
      {/* Dropdown chevron */}
      <polygon points="452,262 458,262 455,268" fill="var(--text-tertiary)" opacity="0.9" />

      {/* Submit button */}
      <rect x="170" y="300" width="300" height="32" rx="6" fill="var(--accent)" opacity="0.5" stroke="var(--accent)" strokeWidth="1.5" strokeOpacity="0.5" />
      <rect x="283" y="312" width="74" height="8" rx="2" fill="var(--accent)" opacity="0.9" />

      {/* Skip link */}
      <rect x="290" y="342" width="60" height="6" rx="2" fill="var(--text-tertiary)" opacity="0.75" />
    </svg>
  );
}
