# Pulse

A UX instrument for designers. Pulse turns behavior data into the question a designer actually asks: where are people getting stuck, which component is causing it, and what should change.

**Live:** https://pulse-rotemgotlieb-8238s-projects.vercel.app · **Case study:** https://www.rotemgotlieb.com/work/pulse.html

![Pulse home: today's priority, the 7-day friction timeline, the task board with a friction overlay, and the top friction zones](media/pulse-home.png)

## What it does

- **Today's priority.** The single worst open issue sits at the top, with how many users it affects and one click to open it.
- **A 7-day timeline you can scrub.** Drag the range or use the arrow keys; every panel on the page follows the selected window.
- **Friction drawn on the screen itself.** Rage clicks, dead clicks, attention and general friction render as layers over the real interface, so the problem shows up where it happens.
- **Compare two moments.** Pick two points in time and see what got better or worse between them.
- **Issue deep dive.** Each issue is tied to a component, with a diagnosis and prioritized design recommendations.
- **Keyboard first.** `?` shows every shortcut.

Pulse is a portfolio prototype. It runs on prepared data and needs no backend.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui on Radix, Motion, Floating UI. Tests with Vitest and Testing Library (19 test files in `__tests__/`).

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run test:run   # unit and component tests
```

## How it was built

I designed and built Pulse, with Claude Code doing most of the typing. The rules I hold the work to are in the repo: `CLAUDE.md` and `.claude/rules/` (design, process, React pitfalls, the instrument's time model), plus `.claude/immune.md`, a checklist read before every commit.

Shared for review. All rights reserved.
