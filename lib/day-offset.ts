// Plain words for a template step's Days value (Nov 30, Cecilia Ye): Due date = Day 1 − Days,
// so a positive number is before Day 1 and a negative number is after it.
export function describeDayOffset(days: number | null | undefined): string {
  if (days === null || days === undefined || !Number.isFinite(days)) return "";
  if (days === 0) return "On Day 1";
  const n = Math.abs(Math.trunc(days));
  const when = days > 0 ? "before" : "after";
  const dayWord = n === 1 ? "day" : "days";
  if (n >= 14) {
    const weeks = Math.round(n / 7);
    return `${n} ${dayWord} ${when} Day 1 (about ${weeks} weeks)`;
  }
  return `${n} ${dayWord} ${when} Day 1`;
}
