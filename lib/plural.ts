// "1 task", "3 tasks", "0 tasks" instead of "3 task(s)" (Nov 22, UI consistency pass).
// For words that do not just add "s", pass the plural: plural(2, "person", "people").
export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}
