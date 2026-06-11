# Pulse Immune System — Pre-commit / Review Checklist

Negative checklist of historical failures. Read only at pre-commit/review time; verify every box before claiming done.

### Data semantics & math
- [ ] Does every consumer of `peakDayOffset` (0 = oldest day, 6 = today) go through `peakDayToHoursAgo()` in lib/scrubberMetrics.ts instead of re-deriving the axis locally?
- [ ] Does every text readout of the canvas share its exact semantics — a symmetric gaussian window centered on the playhead, never a one-sided lookback?
- [ ] Do test fixtures assert against the authoritative consumer (HeatmapLayer), not just mirror the implementation's own convention assumption?
- [ ] Are near-zero denominators guarded in every percent gauge (no "+966%" artifacts)?
- [ ] Does `parseRecentSpike` return the second value of a chained spike ("+50% → -10%" yields -10, not +50)?
- [ ] Does ship-event narrative copy agree with what the live issue data actually shows at that timestamp?

### Pointer & drag lifecycle
- [ ] Does Esc (and any mode teardown) also end in-flight drags, so a captured pointermove cannot resurrect the dead mode?
- [ ] Is `pointercancel` handled as teardown-only, never committing a click/spawn the way `pointerup` does?
- [ ] Is pointer capture set on an element that survives the gesture (the track, not a handle that unmounts mid-drag)?

### Accessibility
- [ ] When a focused control unmounts on mode exit, is focus moved explicitly instead of dropping to `<body>`?
- [ ] Are drags free of double announcements (no `role="status"` live region firing alongside slider value changes)?
- [ ] Does any `aria-label` override descendant text that carries severity or meaning a screen reader needs?
- [ ] Does `aria-valuenow` increase in the APG direction (Right/Up = more), even though the internal model is hours-ago?

### Visual & layout
- [ ] Is every overlay/spotlight/tooltip DOM- or ref-anchored to its target, with zero hand-typed pixel coordinates (tour spotlight regression)?
- [ ] Is `--accent` (#F07856, 2.74:1 on cream) or friction-teal ever the sole identifier of a control instead of `--accent-stroke`/graphite?
- [ ] Is any feature's only readout (or its WCAG text equivalent) routed through `.side-panel`, which is `display:none` below 1400px, instead of stacking under the canvas?
- [ ] Do clickable list cards reserve 32-36px right padding so wrap-able titles never collide with the hover arrow?

### Copy & honesty
- [ ] Zero em dashes in user-facing strings (use commas)?
- [ ] Zero fake interactivity — no Coming-Soon toasts, fake spinners, or inputs that look interactive but do nothing?

### React & hydration
- [ ] No sessionStorage/localStorage reads during render — first client paint must match server HTML (read in effects or a lazy gate)?
- [ ] If `useState` throws null on a dispatcher, did `npm ls react` confirm exactly one React copy before debugging app code?

### Build & environment
- [ ] Were `app/globals.css` and `lib/utils.ts` snapshot-diff-restored around any `shadcn init` (it overwrites both unconditionally)?
- [ ] Is `@vitejs/plugin-react` on v5, not v6 (v6 duplicates the React 19 JSX runtime)?
- [ ] Is the dev server on the project port, never 3000, to avoid colliding with other running dev servers?
- [ ] Did `npm run build` pass as the gate (dev mode hides strict-TS and useSearchParams/Suspense prerender errors)?

### Process & artifacts
- [ ] Are `_review/` binaries intact — verify with `ffprobe` duration, not file size (a re-record once clobbered hero-04-compare.mov to a 36-byte stub)?
- [ ] Was visual build iteration done hands-on with browser screenshots, not delegated to workflow agents (7 failed thumbnail iterations)?
- [ ] Do "what's wrong now" selectors filter status === "open" so monitoring/resolved issues never surface as priority or tab severity?
- [ ] Is every visually-hidden-via-opacity control also removed from the tab order (tabIndex -1 + aria-hidden)?
- [ ] Does any debounced/polite live region announce on mount or during a mode that owns the channel (compare)?
- [ ] When data is re-authored, were ALL companion fields updated (projectedEvidence before-leg, trendData peak day, DiagnosisCard copies)?
