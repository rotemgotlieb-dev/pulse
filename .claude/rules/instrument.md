# Pulse instrument domain model: time, scrubber, compare, heatmap

### Canonical time conventions
- Time is "hours-ago" scalars: 0 = now, 168 = 7 days ago (oldest). `TRACK_DAYS = 7`, `TRACK_HOURS = 168` are exported from `lib/scrubberMetrics.ts`; never re-derive 168 locally.
- `peakDayOffset` counts FORWARD through the track: 0 = oldest day (6 days ago), 6 = today. Peaks center at noon of their day. It lives in `data/issues.json` (hand-authored, data drives visuals).
- THE mapping is `peakDayToHoursAgo()` in `lib/scrubberMetrics.ts` (`(TRACK_DAYS-1-offset)*24 + 12`). Every consumer MUST go through it; three helpers shipped with the axis inverted by re-deriving locally.
- Never compare `peakDayOffset` against hours-ago values directly; that inversion is exactly the bug compareDiff shipped with.
- `SIGMA_HOURS = 18` (gaussian bloom width) is exported from `scrubberMetrics`; HeatmapLayer imports it so canvas and metrics can never drift.
- Zone intensity = `clamp(severityIntensity * gauss(σ=18h), 0.15, 1.0)`; a bloom is visibly above the 0.15 render floor for roughly ±30h around its peak.
- When a data field's meaning is a convention (axis direction, origin, units): exactly one exported mapping function, and tests must assert against the authoritative consumer (the canvas formula), not fixtures that mirror the implementation's assumption.

### Scrubber (HeroScrubber)
- Internal model is hours-AGO, but `aria-valuenow` reports hours-INTO-track so Right/Up = more, matching APG. ArrowUp/Down mirror Left/Right; PageUp/Down = 3-day jumps; Home/End = track ends.
- `aria-valuetext` uses the same UTC date formatting as the visible labels (one calendar, every channel).
- Delta badge = percent of playhead intensity vs the week's AVERAGE intensity (`computeIntensityDelta`, samples every 12h). Never use window-start as reference: a near-zero denominator yields "+966%" broken-gauge readings.
- Sparkline points are ordered oldest → newest; an issue peaking today lands in the LAST point. An axis-direction guard test enforces this.
- Ship events live in `getShipEvents()` (scrubberMetrics), chronological oldest-first at fixed hoursAgo positions; each `issueId` must be a `data/fix-previews.json` rich-tier id (ISS-001/002/010/011) so FixPreviewSlot hydrates deterministically.

### Compare mode
- Esc CANCELS compare and restores the pre-compare playhead from a snapshot; "Exit compare" COMMITS. Keep this split.
- A compare window is a band CENTERED on the playhead: `|peak − playhead| <= windowHours/2`. `COMPARE_WINDOW_HOURS = 60` (±30h) is owned by `lib/compareDiff.ts` and matches the gaussian visibility envelope above the 0.15 floor. One-sided lookbacks misclassify zones the canvas visibly shows.
- "Present" in the diff means "visibly firing on the canvas at that moment". Any text readout claiming to describe a visualization must share its exact semantics (axis, origin, envelope). Regression repro: peak 36h ago, playheads 0h/48h → "resolved".
- Diff rows are presence-based (appeared / resolved / unchanged); no fabricated metrics. Row click opens the diagnosis card WITHOUT moving playheads.
- Canvas stays whole (no split view); it follows the LAST-MOVED playhead.
- Dual thumbs are crossable, so labels are POSITIONAL: whichever thumb is older announces "Compare-from time". Fixed identity labels lie once thumbs cross.
- On mode exit/spawn the focused control unmounts: move focus explicitly (exit → main thumb; spawn → new compare thumb so arrows steer it immediately).
- Esc (any mode teardown) must kill in-flight drags: `move()` no-ops when the mode is off, and keydown calls `endDrag()` before `onCancelCompare()`. Esc on a scrubber thumb is handled inside HeroScrubber and stops propagation.
- `pointercancel` must never commit an action: branch on `e.type`, tear down only. Capture the pointer on the track (survives the gesture), not the + handle (unmounts on spawn). Click-vs-drag slop: 4px mouse, 10px touch.
- ComparePanel is the feature's ONLY readout and its WCAG 1.1.1 text equivalent: it stacks under the canvas below 1400px (`.compare-stack`). Never route a feature's only readout through `.side-panel` (display:none below 1400px).

### Heatmap coupling
- HeatmapLayer renders a SYMMETRIC gaussian (σ = SIGMA_HOURS) centered at `peakDayToHoursAgo(peakDayOffset)`; it imports both from `scrubberMetrics`. Any new time-aware feature must reuse these, never re-derive peak centers or width.
- In compare mode both windows must agree with what the canvas shows; if the envelope math changes (σ, floor), update `COMPARE_WINDOW_HOURS` to match.

### Esc cascade (app/page.tsx)
- Order: helpOpen → connectOpen → compareOpen (CompareView) → openDrawer → openZoneId → compare.isComparing. Time-compare unwinds LAST: a diagnosis card opened from the diff list is more recent than the compare mode that spawned it.
- New surfaces join the cascade by recency: most-recently-opened closes first; each Esc unwinds exactly one layer.
