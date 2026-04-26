/**
 * Phase 8b data injection — adds three fields to issues.json:
 *   - implementations[]   : per-recommendation diff + meta. Stub for non-ISS-002.
 *   - wcagVerification    : ISS-002 only — current vs fixed comparison.
 *   - sessionEvidence[]   : ISS-002 only — 5 representative sessions.
 *
 * Plus principles.json (new) — definitions for the via-pill tooltip.
 */
import { readFileSync, writeFileSync } from "node:fs";

const ISSUES_PATH = "/Users/rotemgotlieb/Desktop/Pulse/pulse/data/issues.json";
const COMPS_PATH  = "/Users/rotemgotlieb/Desktop/Pulse/pulse/data/components.json";
const PRINCIPLES_PATH = "/Users/rotemgotlieb/Desktop/Pulse/pulse/data/principles.json";

const issues = JSON.parse(readFileSync(ISSUES_PATH, "utf8"));
const comps  = JSON.parse(readFileSync(COMPS_PATH,  "utf8"));
const compByName = Object.fromEntries(comps.map((c) => [c.name, c]));

/* ── ISS-002 implementations (thorough) ─────────────────────────────────── */

const ISS_002_IMPLEMENTATIONS = [
  {
    recommendationIndex: 0,
    diff: [
      { type: "context", text: ".kanban-column-gutter {" },
      { type: "remove",  text: "  width: 4px;" },
      { type: "add",     text: "  width: 4px;" },
      { type: "add",     text: "  padding-inline: 10px;     /* invisible 24px hit target */" },
      { type: "add",     text: "  margin-inline: -10px;     /* preserves visual layout */" },
      { type: "add",     text: "  cursor: col-resize;" },
      { type: "context", text: "}" },
    ],
    filesChanged: 1,
    linesAdded: 4,
    linesRemoved: 1,
    affectedInstances: compByName["KanbanColumn"]?.instanceCount ?? 247,
  },
  {
    recommendationIndex: 1,
    diff: [
      { type: "context", text: "// components/kanban/KanbanColumn.tsx" },
      { type: "remove",  text: "function KanbanColumn({ tasks, columnId }: Props) {" },
      { type: "add",     text: "function KanbanColumn({ tasks, columnId, isDragging }: Props) {" },
      { type: "add",     text: "  const dropAffordance = isDragging" },
      { type: "add",     text: "    ? <span className=\"kanban-drop-affordance\" aria-hidden />" },
      { type: "add",     text: "    : null;" },
      { type: "context", text: "  return (" },
      { type: "context", text: "    <div className=\"kanban-column\">" },
      { type: "add",     text: "      {dropAffordance}" },
      { type: "context", text: "      {tasks.map(...)}" },
      { type: "context", text: "    </div>" },
      { type: "context", text: "  );" },
      { type: "context", text: "}" },
    ],
    filesChanged: 2,
    linesAdded: 5,
    linesRemoved: 1,
    affectedInstances: compByName["KanbanColumn"]?.instanceCount ?? 247,
  },
  {
    recommendationIndex: 2,
    diff: [
      { type: "add",     text: "import { ContextMenu } from \"@/components/ui/ContextMenu\";" },
      { type: "context", text: "" },
      { type: "context", text: "function TaskCard({ card, columns }: Props) {" },
      { type: "add",     text: "  const moveItems = useMemo(" },
      { type: "add",     text: "    () => columns" },
      { type: "add",     text: "      .filter((c) => c.id !== card.columnId)" },
      { type: "add",     text: "      .map((c) => ({ label: `Move to ${c.title}`, action: () => moveCard(card.id, c.id) })),"},
      { type: "add",     text: "    [columns, card]," },
      { type: "add",     text: "  );" },
      { type: "remove",  text: "  return <Card draggable {...handlers} />;" },
      { type: "add",     text: "  return <ContextMenu items={moveItems}><Card draggable {...handlers} /></ContextMenu>;" },
      { type: "context", text: "}" },
    ],
    filesChanged: 3,
    linesAdded: 8,
    linesRemoved: 1,
    affectedInstances: compByName["KanbanColumn"]?.instanceCount ?? 247,
  },
];

/* ── ISS-002 WCAG verification ───────────────────────────────────────────── */

const ISS_002_WCAG = {
  criterion: "2.5.5",
  name: "Target Size",
  description:
    "Target Size (Enhanced) requires interactive elements be at least 44×44 CSS pixels. The proposed fix brings drop zones to 24×56 — meeting the minimum standard with margin.",
  current: { value: "4×52px", label: "fails 2.5.5" },
  fixed:   { value: "24×52px", label: "passes 2.5.5" },
  preserved: [
    "Contrast ratio maintained",
    "Keyboard accessibility unchanged",
    "Screen reader semantics preserved",
  ],
};

/* ── ISS-002 session evidence (5 representative sessions) ────────────────── */

const ISS_002_SESSIONS = [
  { userId: "USER #2841", duration: "0:42", device: "TRACKPAD", outcome: "abandoned" },
  { userId: "USER #1163", duration: "1:08", device: "TRACKPAD", outcome: "succeeded-after-n-tries", attemptCount: 3 },
  { userId: "USER #4502", duration: "0:31", device: "MOUSE",    outcome: "succeeded-after-n-tries", attemptCount: 2 },
  { userId: "USER #0917", duration: "0:54", device: "TRACKPAD", outcome: "abandoned" },
  { userId: "USER #3220", duration: "1:27", device: "TOUCH",    outcome: "succeeded-after-n-tries", attemptCount: 4 },
];

/* ── stub implementations for non-ISS-002 issues ─────────────────────────── */

function stubImplementations(issue) {
  const usage = compByName[issue.component]?.instanceCount ?? 0;
  return (issue.recommendations ?? []).map((_rec, i) => ({
    recommendationIndex: i,
    diff: [
      { type: "context", text: "// Diff preview coming soon" },
    ],
    filesChanged: 0,
    linesAdded: 0,
    linesRemoved: 0,
    affectedInstances: usage,
  }));
}

/* ── apply ────────────────────────────────────────────────────────────────── */

for (const issue of issues) {
  if (issue.id === "ISS-002") {
    issue.implementations  = ISS_002_IMPLEMENTATIONS;
    issue.wcagVerification = ISS_002_WCAG;
    issue.sessionEvidence  = ISS_002_SESSIONS;
  } else {
    issue.implementations  = stubImplementations(issue);
    // wcagVerification + sessionEvidence intentionally omitted — sections
    // hide cleanly when undefined (per spec: "skip if not present in data").
  }
}

writeFileSync(ISSUES_PATH, JSON.stringify(issues, null, 2) + "\n");
console.log(`updated ${issues.length} issues`);

/* ── principles.json (new — UX-principle definitions for the tooltip) ────── */

const PRINCIPLES = {
  "Fitts's Law": {
    body: "The time required to acquire a target is a function of the distance to the target and its size. Interactive targets should be sized large enough that pointer acquisition is reliable — small targets are slow and error-prone, especially on indirect input devices like trackpads.",
    learnMore: "#",
  },
  "Hick's Law": {
    body: "Decision time grows logarithmically with the number of choices. When a user faces too many options at once, the cost of choosing increases sharply. Reduce choices, group them, or progressively reveal them to keep decisions manageable.",
    learnMore: "#",
  },
  "Miller's Law": {
    body: "Working memory holds roughly 7±2 chunks of information at once. Interfaces that present long flat lists or many simultaneous controls force users to scan repeatedly, raising cognitive load. Group, chunk, or paginate to bring active items inside this limit.",
    learnMore: "#",
  },
  "Jakob's Law": {
    body: "Users spend most of their time on other interfaces, so they expect yours to behave like the ones they already know. Adopting platform conventions lowers the cost of learning. Deviate only when the new pattern clearly outperforms the familiar one.",
    learnMore: "#",
  },
  "Visibility of System Status": {
    body: "The system should always tell users what is happening, through appropriate feedback within reasonable time. When a control silently changes state — disabled, loading, succeeded — without visible signal, users repeat actions and lose confidence in the interface.",
    learnMore: "#",
  },
  "User Control and Freedom": {
    body: "Users frequently take wrong steps and need a clearly marked path out — undo and redo, escape hatches from modals, the ability to abandon a flow without penalty. Interfaces that trap users into commitment break trust quickly.",
    learnMore: "#",
  },
  "Error Prevention": {
    body: "Better than good error messages is a careful design that prevents problems from happening in the first place. Confirmation prompts, inline validation, and constraint-based inputs all reduce the cost of recovery before recovery becomes necessary.",
    learnMore: "#",
  },
  "Recognition over Recall": {
    body: "Minimize the user's memory load by making objects, actions, and options visible. Recognizing a control on screen is faster and more reliable than recalling its name or location from memory. Surface what's relevant when it's relevant.",
    learnMore: "#",
  },
  "Progressive Disclosure": {
    body: "Reveal advanced or rarely used controls only when they are needed. Showing everything at once raises perceived complexity and slows novice users. Layering information by frequency of use keeps the primary path uncluttered.",
    learnMore: "#",
  },
  "Information Scent": {
    body: "Users follow trails of information toward their goal. Each link, button, or label is a 'scent' — the stronger and more accurate the cue, the faster users find what they need. Vague or ambiguous labels weaken the trail and increase navigation cost.",
    learnMore: "#",
  },
  "Cognitive Load": {
    body: "The mental effort an interface demands to be used. High cognitive load makes interactions feel difficult even when they are technically simple. Reduce load by minimizing required choices, surfacing only what's relevant, and keeping visual hierarchy clear.",
    learnMore: "#",
  },
  "Aesthetic-Usability Effect": {
    body: "Users perceive aesthetically pleasing designs as more usable than less attractive ones. Visual quality buys patience: users tolerate small frictions in beautiful interfaces longer than in ugly ones. It is not a substitute for usability — it amplifies it.",
    learnMore: "#",
  },
  "Use of Color (WCAG 1.4.1)": {
    body: "Color must not be the only means of conveying information. Users with color-vision deficiencies, in low light, or on monochrome displays will miss meaning carried by color alone. Pair color with shape, label, or icon so the message survives any rendering condition.",
    learnMore: "#",
  },
  "Accessibility (Focus Management)": {
    body: "Keyboard focus must be visible, predictable, and trapped appropriately within modal contexts. Users navigating without a pointer rely on focus order to understand structure. Lost or jumping focus breaks orientation; missing focus rings break perceptibility.",
    learnMore: "#",
  },
  "Accessibility (Semantic Structure)": {
    body: "Use HTML elements for what they describe, not how they look. Headings, lists, buttons, and landmarks each carry semantic meaning that assistive technology depends on. Visual styling can be reshaped freely; semantic structure must match content meaning.",
    learnMore: "#",
  },
  "Accessibility (Text Alternatives)": {
    body: "All non-text content — images, icons, charts, video — must have a text alternative that serves the same purpose. Decorative imagery uses empty alt text so screen readers skip it; meaningful imagery describes its function or content.",
    learnMore: "#",
  },
};

writeFileSync(PRINCIPLES_PATH, JSON.stringify(PRINCIPLES, null, 2) + "\n");
console.log(`wrote ${Object.keys(PRINCIPLES).length} principles to principles.json`);
