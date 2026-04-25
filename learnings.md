# Pulse — Session Log

This file is the running session log required by the **Living Observatory** contract in `~/Desktop/Pulse/CLAUDE_pulse.md` (see "THE LEARNINGS.MD CONTRACT" section).

**Read at session start.** Append at session end using the template below.

The point of this file is to prevent re-debugging the same bug, re-trying a dead-end approach, or re-discovering a constraint that was already paid for in a prior session. Past attempts and lessons compound here so the next session starts ahead, not from zero.

---

## Session entry template

```markdown
## Session YYYY-MM-DD — [one-line description]

### What was attempted
- [changes made this session]

### What worked
- [things that succeeded]

### What broke
- [things that failed and why]

### Lessons for next session
- [specific takeaways]

### Files modified
- [list of files touched]
```

---

## Session 2026-04-24 — Foundation pass: Living Observatory shell

### What was attempted
- Wiped legacy `app/` routes (brief, components, components-health, issues, page.tsx) and the entire `components/` directory.
- Removed `recharts`. Added the new `motion` package; left `framer-motion` installed per spec.
- Rewrote `app/globals.css` with the full token system from `CLAUDE_pulse.md`: paper/cream/warm-gray surfaces, ink/graphite/slate text, friction LUT, severity scale, accent (`#F07856`), 4px-base spacing, 8/14/20px radii, warm shadows, Apple SF ease, and a `paper-rise` mount keyframe.
- Rewrote `app/layout.tsx` with three Google Fonts via `next/font`: Geist (`--font-geist`), Instrument Serif normal+italic (`--font-serif`), JetBrains Mono (`--font-mono`). Document title set to "Pulse — Living UX Observatory".
- Built `app/page.tsx` as a single client component with: 64px left rail (Pulse wordmark + 3 inert Lucide icons), top prompt bar with italic-serif placeholder + 3 hover-lift chips, 6 page tabs with React state (Task Board default), 16:10 cream canvas card with serif-italic "{ActivePage} canvas — heatmap mounts here", scrubber strip placeholder, and a right-side Friction Zones panel that pulls the first 3 issues for the active page from `data/issues.json`.
- Verified dev server with `next dev` (Turbopack) on port 3344. Captured screenshots at 1440×900 and 1680×1000 via Playwright into `pulse/_review/`.

### What worked
- Tailwind v4's `@theme inline` block accepted every Living Observatory token cleanly; surfacing them as `--color-*` made them addressable from JSX inline style without bespoke utility classes.
- `next/font/google` for Instrument Serif accepted `style: ["normal", "italic"]` so the italic placeholder + headings work without a second font import.
- Pulling real issues for the side panel from `data/issues.json` worked first try — 3 real Task Board issues (KanbanColumn, DatePicker, TaskCard) appear on initial load.
- Playwright screenshots confirmed zero console / page errors at both viewport widths.

### What broke
- `pnpm` wasn't installed on this machine; the project's existing lockfile is `package-lock.json`. Used `npm` instead — same outcome. Future sessions should not assume pnpm.
- First pass used Tailwind's `xl:` prefix (1280px) for the side-panel breakpoint, but the spec says "only when viewport > 1400px". Fixed by adding `.side-grid` / `.side-panel` rules to `globals.css` with a precise `@media (min-width: 1400px)` block. Lesson: when a spec gives a numeric breakpoint, don't reach for the nearest Tailwind preset — write the media query.
- ~~Not a git repo at `/Users/rotemgotlieb/Desktop/Pulse` — could not confirm the `rebuild/observatory` branch.~~ **Correction (next session):** the git repo lives one level deeper, at `~/Desktop/Pulse/pulse/`. The branch `rebuild/observatory` is correct and contains commit `2d2e992` ("Snapshot before Observatory rebuild") as the parent of the foundation-pass changes. Future sessions: `cd pulse/` before any `git` command.
- `lib/utils.ts` still references the previous palette's tokens (`--critical`, `--warning`, old `--accent` as electric teal). Left it intact for now since the foundation only needs `cn` and `formatNumber`. The `getSeverityColor` / `getSeverityBg` / `getScoreColor` helpers will silently render the wrong colors if used — they need rewriting to the `--sev-*` and friction tokens before any data wiring uses them.

### Lessons for next session
- **Token-first wins.** Defining every token in `:root` and bridging through `@theme inline` made every component trivially restyle-able with `style={{ background: "var(--cream)" }}`. Avoid one-off Tailwind colors — always reach for the token.
- **Inline `style` is fine here.** Foundation-pass components use inline `style` heavily for tokens. That's intentional: it makes the Living Observatory contract enforceable at a glance and avoids bespoke utility names. When patterns repeat (chip, card, mono-caption), extract to small components, not utility classes.
- **Devtools indicator.** Next.js 16's bottom-left "N" devtools indicator shows up in screenshots. If it bothers reviewers, hide via `next.config.ts` `devIndicators: false` — but it's a no-op in production builds.
- **Rebuild `lib/utils.ts` severity helpers** before wiring real severity coloring on cards or hot zones.

### Files modified
- pulse/package.json (recharts removed, motion added)
- pulse/app/globals.css (full rewrite — Living Observatory tokens)
- pulse/app/layout.tsx (full rewrite — three Google fonts, new metadata)
- pulse/app/page.tsx (new — foundation shell)
- pulse/app/{brief,components,components-health,issues}/ (deleted)
- pulse/components/ (deleted entirely)
- pulse/_review/foundation-01-1440.png (new screenshot)
- pulse/_review/foundation-01-1680.png (new screenshot)
- pulse/_review/shoot.mjs (Playwright shot script — keep for next session)
- pulse/learnings.md (this entry)

---
