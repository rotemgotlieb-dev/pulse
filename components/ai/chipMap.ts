export type ChipAction =
  | { kind: "fly"; issueId: string }
  | { kind: "toast"; message: string };

/**
 * Hardcoded chip → action map. Issue ids are pinned (not computed) so the
 * case-study video stays reproducible if mock data shifts.
 *
 * Targets, derived once from current issues.json:
 * - "Worst issue right now"        → ISS-002 (KanbanColumn, critical, 9.8k users)
 *                                    → highest-severity Task Board issue with the most affected users
 * - "What degraded this week?"     → ISS-003 (DatePicker, critical, trend +15)
 *                                    → largest positive trend value among Task Board issues
 */
export const CHIP_MAP: Record<string, ChipAction> = {
  "Worst issue right now": { kind: "fly", issueId: "ISS-002" },
  "What degraded this week?": { kind: "fly", issueId: "ISS-003" },
  "Show me the fix for the date picker": { kind: "toast", message: "Coming soon" },
};

/** Free-text submission also deferred. Replaced in Chunk 2 (inline hint, no auto-routing). */
export const FREE_TEXT_FALLBACK = {
  kind: "toast" as const,
  message: "Coming soon",
};
