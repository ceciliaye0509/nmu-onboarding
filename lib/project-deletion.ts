// Rules for deleting a project, tested without Airtable.
// Decided Nov 6 (Carmen): an Admin can permanently delete a project and all of its tasks
// from the app, after typing the project name to confirm.

export type DeletableTask = { notes: string; completedDate: string };

/** What the confirmation screen tells the Admin will be lost. */
export function summarizeProjectTasks(tasks: DeletableTask[]) {
  return {
    total: tasks.length,
    completed: tasks.filter(t => t.completedDate).length,
    withNotes: tasks.filter(t => t.notes.trim()).length,
  };
}

function normalize(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

/** The typed confirmation must equal the project name (ignoring case and extra spaces). */
export function confirmationMatches(projectName: string, typed: string): boolean {
  const expected = normalize(projectName);
  return expected !== "" && expected === normalize(typed);
}

/** A task linked to more than one project would also be removed from the others. */
export function sharedTaskCount(projectId: string, taskSessionIds: string[][]): number {
  return taskSessionIds.filter(ids => ids.includes(projectId) && ids.some(id => id !== projectId)).length;
}
