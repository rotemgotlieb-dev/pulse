/**
 * One-shot: inject deepDiagnosis + reasoning + recommendations + heroMetrics
 * into pulse/data/issues.json. ISS-002 thorough; others stub.
 */
import { readFileSync, writeFileSync } from "node:fs";

const PATH = "/Users/rotemgotlieb/Desktop/Pulse/pulse/data/issues.json";
const issues = JSON.parse(readFileSync(PATH, "utf8"));

/** thorough authoring for ISS-002 (KanbanColumn). */
const ISS_002_DEEP = {
  deepDiagnosis: [
    "The drop zones between Task Board columns measure 4px wide. At sustained scroll speeds and trackpad acceleration curves, this is below the threshold of reliable acquisition for most pointer hardware. Fitts's Law puts the minimum reliable target for high-frequency interactions at 24px on desktop pointers, and roughly twice that on touch. The current implementation is well outside both.",
    "Behavior reflects this. Users average 3.2 click attempts per successful drag, against a baseline of ~1.1 for similar Kanban patterns across the analyzed corpus. 42% of failed drags result in cards landing in adjacent columns the user did not intend, which then requires a corrective drag — a second chance at the same narrow target. The cost is paid twice.",
    "The affected segment is concentrated. 71% of friction events come from trackpad users, who lack the mechanical precision of a wheel mouse. Power users — those with >50 cards in flight — are 3x as likely to encounter the issue per session, because they trigger more drags. The two segments overlap heavily, which is why this issue indexes high on retention-critical accounts despite being a single-component bug.",
    "Trend over the last 7 days is sharply up. Friction sessions grew from 1,012 to 1,247 (+23%), correlating with the 2026-02-23 release that tightened column gutters from 8px to 4px as part of a density pass. The change shipped without an interaction audit; the friction signal surfaced within 36 hours.",
    "The fix is well-scoped. Three approaches sit on a spectrum from CSS-level patch to interaction-pattern rework, and the projected impact decreases the further down the patch path you go.",
  ].join("\n\n"),
  reasoning: [
    {
      icon: "MousePointerClick",
      text: "Average 3.2 click attempts per successful drag — 2.1 above the baseline for similar Kanban patterns.",
    },
    {
      icon: "Users",
      text: "Trackpad users (71% of affected sessions) face 4x the failure rate of wheel-mouse users due to lower pointer precision.",
    },
    {
      icon: "Ruler",
      text: "4px drop zones violate Fitts's Law minimum reliable target size of 24px for high-frequency interactions.",
    },
  ],
  recommendations: [
    {
      title: "Widen drop zones to 24px minimum with invisible padding",
      difficulty: "QUICK WIN",
      body: "Add 10px of inline padding on each side of the column gutter, hit-area only — visual gutter stays at 4px to preserve the dense layout. The drop target becomes 24px wide while the column geometry is unchanged. Pure CSS change, no React state.",
      impact: "↓ 84% friction projected",
      effort: "~2 dev hours",
      wcag: "Resolves WCAG 2.5.5",
    },
    {
      title: "Add visual drop-zone affordance on drag-start",
      difficulty: "MEDIUM EFFORT",
      body: "When a card is picked up, fade in a 24px-wide highlight stripe between every column. Users see a target rather than guessing one. Pairs naturally with the wider hit area — affordance + acquisition reinforcing each other.",
      impact: "↓ 67% friction projected",
      effort: "~1 dev day",
    },
    {
      title: "Replace column-based dragging with explicit Move-to menu",
      difficulty: "SIGNIFICANT CHANGE",
      body: "Add a context-menu pattern: right-click or long-press a card surfaces a list of column destinations. Drag remains, but is no longer the only path. Trackpad users get a precision-free fallback that meets WCAG 2.5.7's pointer-cancellation criterion.",
      impact: "↓ 92% friction projected",
      effort: "~1 dev week",
      wcag: "Adds WCAG 2.5.7 compliance",
    },
  ],
  heroMetrics: {
    affectedLabel: "12.7k",
    affectedSubtitle: "71% trackpad users",
    sessions: "1,247",
    sessionsSubtitle: "↑ 23% week over week",
    sessionsTrend: "up",
    confidence: "High",
    confidenceSubtitle: "Based on 1,847 evidence points",
    impactValue: "−84%",
    impactSubtitle: "Friction reduction projected",
  },
};

/** stub authoring helper for non-ISS-002 issues. */
function stub(issue) {
  // Pick a single recommendation pulled from the existing flat array.
  const firstRec = issue.recommendation?.[0] ?? "Pattern adjustment";
  const secondRec = issue.recommendation?.[1];

  // Format affected users to "Xk" / number for hero strip.
  const u = issue.affectedUsers;
  const affectedLabel = u >= 1000 ? `${(u / 1000).toFixed(1).replace(/\.0$/, "")}k` : `${u}`;

  // sessions roughly = affectedSessions from evidence (already a string).
  const sessions = issue.evidence?.affectedSessions ?? affectedLabel;
  const recentSpike = issue.evidence?.recentSpike ?? "";
  const sessionsTrend =
    /^\+/.test(recentSpike) ? "up" : /^−|^-/.test(recentSpike) ? "down" : "flat";

  return {
    deepDiagnosis: issue.diagnosis,
    reasoning: [
      {
        icon: "BarChart3",
        text: `${affectedLabel} users affected across ${sessions} sessions in the last 7 days.`,
      },
      {
        icon: "Users",
        text: `${issue.evidence?.topSegment ?? "Mixed segment"} of affected sessions sit in this segment.`,
      },
      {
        icon: "TrendingUp",
        text: `Trend ${recentSpike || "flat"} this week — ${issue.confidence ?? "medium"} confidence.`,
      },
    ],
    recommendations: [
      {
        title: firstRec,
        difficulty: "MEDIUM EFFORT",
        body: `Targeted fix for ${issue.component}. Rolls into the next release window.`,
        impact: "Friction reduction projected",
        effort: "TBD",
        ...(issue.wcagCriteria ? { wcag: `Resolves WCAG ${issue.wcagCriteria}` } : {}),
      },
      ...(secondRec
        ? [
            {
              title: secondRec,
              difficulty: "SIGNIFICANT CHANGE",
              body: `Broader pattern adjustment. Coordinates with the design system.`,
              impact: "Larger projected reduction",
              effort: "TBD",
            },
          ]
        : []),
    ],
    heroMetrics: {
      affectedLabel,
      affectedSubtitle: issue.evidence?.topSegment ?? "Mixed segments",
      sessions,
      sessionsSubtitle: recentSpike
        ? `${sessionsTrend === "up" ? "↑" : sessionsTrend === "down" ? "↓" : "→"} ${recentSpike.replace(/^[+−-]/, "")} week over week`
        : "Steady this week",
      sessionsTrend,
      confidence: (issue.confidence ?? "medium").replace(/^./, (c) => c.toUpperCase()),
      confidenceSubtitle: `Based on ${sessions} sessions`,
      impactValue: "TBD",
      impactSubtitle: "Projection pending",
    },
  };
}

for (const issue of issues) {
  if (issue.id === "ISS-002") {
    Object.assign(issue, ISS_002_DEEP);
  } else {
    Object.assign(issue, stub(issue));
  }
}

writeFileSync(PATH, JSON.stringify(issues, null, 2) + "\n");
console.log(`updated ${issues.length} issues`);
