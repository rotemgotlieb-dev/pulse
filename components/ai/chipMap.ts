import type { Page } from "@/lib/pages";

/**
 * Per spec § Chip routing fixes:
 *  - All entries are kind: 'fly' (zero 'toast' entries remain).
 *  - Date-picker chip routes to ISS-003 with optional switchToPage so the
 *    canvas page-tab swaps from Task Board to Onboarding before the fly.
 *  - FREE_TEXT_FALLBACK removed entirely. Free-text Enter shows an inline
 *    hint below the prompt, no auto-routing (lock #1, honest-interactivity).
 */
export type FlyAction = {
  kind: "fly";
  issueId: string;
  switchToPage?: Page;
};

export type ChipAction = FlyAction;

export const CHIP_MAP: Record<string, ChipAction> = {
  "Worst issue right now": { kind: "fly", issueId: "ISS-002" },
  "What degraded this week?": { kind: "fly", issueId: "ISS-003" },
  "Show me the fix for the date picker": {
    kind: "fly",
    issueId: "ISS-003",
    switchToPage: "Onboarding",
  },
};
