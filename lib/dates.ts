// Date helpers. All dates in this app are date-only strings ("YYYY-MM-DD").
// "Today" is Pacific time (see CLAUDE.md > Timeline rules).
// We never pass dates through local-time Date objects, which would shift them by a day.

const PACIFIC = "America/Los_Angeles";

/** Today's date in Pacific time, as "YYYY-MM-DD". */
export function todayPacific(): string {
  // The en-CA locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: PACIFIC,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Returns true if the value looks like "YYYY-MM-DD". */
export function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** Adds a number of days (can be negative) to a "YYYY-MM-DD" date. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + days));
  return utc.toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (positive if `to` is later). */
export function daysBetween(from: string, to: string): number {
  const [y1, m1, d1] = from.split("-").map(Number);
  const [y2, m2, d2] = to.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000);
}

/** Due date rule from CLAUDE.md: Day 1 − Days. */
export function dueDateFrom(startDate: string, daysBeforeStart: number): string {
  return addDays(startDate, -daysBeforeStart);
}

/**
 * The task's due date, in this order:
 * 1. Work → Due Date (Saved), if it is a "YYYY-MM-DD" date (set when Stage 2 generates a task)
 * 2. Day 1 − the Step's Days (tasks created before Stage 2)
 * 3. The Work → Due Date formula, cut to its date part
 * Returns "" if none of these gives a date.
 */
export function chooseDueDate(input: {
  saved: string;
  startDate: string;
  days: unknown;
  formula: string;
}): string {
  const saved = input.saved.slice(0, 10);
  if (isIsoDate(saved)) return saved;
  if (isIsoDate(input.startDate) && typeof input.days === "number") {
    return dueDateFrom(input.startDate, input.days);
  }
  const formula = input.formula.slice(0, 10);
  return isIsoDate(formula) ? formula : "";
}

/** "2026-09-17" → "Sep 17, 2026" for display. */
export function formatDate(date: string): string {
  if (!isIsoDate(date)) return date || "—";
  const [y, m, d] = date.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[m - 1]} ${d}, ${y}`;
}
