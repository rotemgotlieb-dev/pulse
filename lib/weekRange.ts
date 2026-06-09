import { startOfWeek, endOfWeek, format } from "date-fns";

export type WeekRange = {
  start: Date;
  end: Date;
  label: string;
};

/**
 * Returns the Monday-Sunday range containing the reference date.
 * Format: "Week of May 26 · June 1, 2025" (middle dot per em-dash rule).
 */
export function getMostRecentMondaySunday(
  reference: Date = new Date(),
): WeekRange {
  const start = startOfWeek(reference, { weekStartsOn: 1 });
  const end = endOfWeek(reference, { weekStartsOn: 1 });
  const startLabel = format(start, "MMMM d");
  const endLabel = format(end, "MMMM d, yyyy");
  return { start, end, label: `Week of ${startLabel} · ${endLabel}` };
}
