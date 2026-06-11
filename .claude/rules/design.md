# Pulse design system + UX rules

### Personas and the 3-second JTBD
- Persona 1: product designer on a 4-15 person team. In 3 seconds: the worst thing to fix today, on a component they own, with evidence to convince the PM.
- Persona 2: Director/VP of Design (buyer, weekly user). In 3 seconds: is the product getting better or worse this week, and is anything on fire.

### Design-thinking standing rules
- Define the 3-second JTBD before any UI. The default view answers "what should I do right now?" before any user action.
- Answer first, explore second. Hierarchy: insight strip > free-text prompt > tabs/filters > drilldown. Never open with a bare prompt.
- Every navigable label (tab, list row, drawer item) carries severity signal: dot + count + trend.
- Layered/multi-mode views must be categorically distinct visuals (thermal bloom vs spikes vs voids vs gaze trail), not palette swaps.
- No "Coming soon" toasts, ever. Every affordance produces a real (or convincingly mocked) response, or does not exist.
- Honest interactivity: nothing looks interactive unless it is. No fake inputs with rotating placeholders, no fake spinners.
- Route destinations must match label promises. "View full report" goes to a report.
- Keyboard shortcuts are table stakes: `/` focus prompt, J/K next/prev, 1-4 layers, Esc dismiss (unwinds one layer per press, most-recent first), `?` help.
- Mobile is a deliberate decision: desktop-first + a deliberately lite mobile view. Accidental responsive is wrong.
- Overlays/spotlights/popovers/callouts must be DOM-anchored to the target: mockups via shared `position:relative` parent + `inset:-Xpx`; production via refs + `getBoundingClientRect()` + `ResizeObserver` + `@floating-ui/react`. Never hand-typed pixel coords.
- First-visit guided tour is standard: 3-5 spotlight steps, dismissible, localStorage-persisted, DOM-anchored, gated >= 1280px.
- Mockup-driven review: ship visual mockups for any layout/hover/density design; expect 3-4 iterations before writing production code.
- Every mockup uses realistic mock content from the real dataset. Empty labeled boxes read as unfinished. Varied content reads real; uniform reads fake.
- Clickable list cards with a right hover-arrow reserve `padding-right: 36px` so wrapping titles never reach the arrow zone. Arrow 0.35 opacity idle, 1.0 + 2px slide on hover.
- Don't decorate; don't add unrequested features; ship one pass at a time.
- Don't route a feature's only readout through a container that hides (`.side-panel` is display:none below 1400px); stack it under the canvas instead.

### Copy
- No em dashes (U+2014) in user-facing strings; use commas. Sweep with `_review/verify-em-dashes.mjs`.
- Banned words: leverage, ensure, passionate, seamless, intuitive, robust, holistic.

### Motion
- Gate every animation on `prefers-reduced-motion` (snap to final state).
- Entrance-only motion. No ambient/idle animation beyond the existing 600ms entrance pulse on the scrubber thumb. No breathing glow at rest.
- Use tokens: `--ease-base: cubic-bezier(0.32, 0.72, 0, 1)`, `--dur-micro` 140ms, `--dur-standard` 400ms, `--dur-heroic` 700ms. One ease + duration per composed gesture.
- The animation spec is the single source of truth for choreography; do not invent timings per-component.

### Color, accent, contrast
- `--accent` (#F07856) is capped to 3 meanings: playhead, active thumb, currently-selected node. Audit any new accent use.
- Raw `--accent` is 2.7:1 on cream and FAILS 3:1 non-text contrast. Use `--accent-stroke` (accent-ink rust in light, raw accent in dark) for rings, focus outlines, hairlines that identify controls.
- `--friction-cool` teal is 1.8:1 on cream, far below 4.5:1. Use `--friction-cool-ink` (#1E7A68 light, raw teal dark) for "improving" text.
- Floors: 4.5:1 small text, 3:1 non-text UI. Friction + severity palettes do not re-theme in dark mode (semantic).

### Severity, hit targets, a11y
- Severity encodes as shape AND color via `SeverityShape` (square=critical, triangle=high/medium, circle=low/info) with aria-label. Color-only fails WCAG 1.4.1.
- Min hit target 24x24 CSS px (WCAG 2.5.8); scrubber thumbs 28px; panel rows 44px min-height.
- Custom-role controls (`role="slider"` etc) need full aria-*; every visualization needs a text equivalent (aria-describedby table or visible list).
- Crossable dual thumbs get positional labels ("Compare-from time" = older); aria-valuenow increases Right/Up; move focus explicitly when a focused control unmounts.

### Preserve homegrown systems
- Never migrate a working homegrown system (Toast, Drawer, theme pre-hydration script, prop-drilled useReducedMotion, radiogroups) to an equivalent library. Libraries are for net-new functionality only.
- Exception: migrate only when the homegrown system has a real defect (broken a11y, keyboard nav, missing reduced-motion path), not because it is old.

### Status-aware selectors + paired contrast tokens (F2)
- Selectors that surface "what's wrong now" (priority strip, tab severity dot/count) must filter `status === "open"`; monitoring/resolved issues neither rank nor color. `Issue.status` is the field.
- Dark-safe text needs a paired `-ink` token for BOTH directions: `--friction-cool-ink` (improving teal) AND `--sev-critical-ink` (worsening red). Raw `--sev-critical` is 3.4:1 on dark cream.
- One source of truth for derived display data: DiagnosisCard reads `issue.projectedEvidence` from JSON, not a hardcoded component-side copy (the copy drifts when data is re-authored).
