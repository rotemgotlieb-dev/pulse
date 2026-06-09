/**
 * Canonical PAGES list. Originally inlined in app/page.tsx. Moved here so
 * lib/selectors.ts (severity sort), lib/useLastSessionMemory.ts (validation),
 * and any future consumer can import without circular deps.
 */
export const PAGES = [
  "Task Board",
  "Onboarding",
  "Settings",
  "Dashboard",
  "Project View",
] as const;

export type Page = (typeof PAGES)[number];
