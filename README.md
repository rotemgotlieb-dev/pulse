# Pulse — AI UX Intelligence Dashboard

Pulse is a designer-first analytics tool that uses AI to diagnose *why* users are struggling, maps issues to specific UI components, and generates prioritized design recommendations.

**This is a portfolio prototype** — fully functional with mock data, no backend required.

## The Concept

Designers ship features but get zero production visibility. Existing analytics tools speak PM language (funnels, bounce rates, conversions). Pulse translates behavioral data into designer language: "Users are stuck here. This component is the problem. Here's what to fix."

## Screens

1. **UX Health Dashboard** — Overall health score, trends, page-level scores, top issues
2. **Issues List** — Filterable table of all detected UX issues
3. **Issue Deep-Dive** — AI-generated diagnosis referencing UX principles + actionable recommendations
4. **Component Health Map** — Visual grid showing which components are healthy or struggling
5. **Weekly UX Brief** — Shareable AI-generated report for stakeholders

## Tech Stack

Next.js 16 · TypeScript · Tailwind CSS v4 · Recharts · Framer Motion · Lucide React

## Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Design Decisions

- **"Calm Command Center"** visual identity — high-density data without clutter
- **Designer vocabulary** throughout — "users are stuck" not "bounce rate increased"
- **AI diagnosis showcase** — the Issue Deep-Dive screen demonstrates AI-native product thinking
- **Dark mode primary** with full light mode support

---

Designed & built by [Rotee Gotlieb](https://rotemgotlieb.com)
