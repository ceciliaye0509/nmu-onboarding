// "Notes from other launches" (Nov 30, Cecilia Ye): on a task page, what people wrote
// on the same template step in other projects, so what one launch learned is there for
// the next one instead of living in one person's head. Read-only: it reads Work → Notes
// and Work → Step, which every task already has. Automatic lines the app writes itself
// (done, reopened, files, edits) are left out; only what a person typed is shown.

export type NoteEntry = { date: string; author: string; text: string };

// Lines the app adds on its own (app/tasks/[id]/actions.ts, app/projects/[id]/actions.ts).
const AUTOMATIC = [
  /^Marked task as done\.$/,
  /^Reopened task\.$/,
  /^Uploaded attachment: /,
  /^Removed attachment: /,
  /^Updated task details/,
];

/** Splits Work → Notes ("YYYY-MM-DD · Name: text", entries separated by a blank line). */
export function parseNotes(notes: string): NoteEntry[] {
  return notes
    .split(/\n\s*\n/)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const match = entry.match(/^(\d{4}-\d{2}-\d{2}) · ([^:\n]+): ([\s\S]*)$/);
      return match ? { date: match[1], author: match[2].trim(), text: match[3].trim() } : { date: "", author: "", text: entry };
    });
}

/** Only what people typed: automatic lines dropped, "Task created." kept only for its first note. */
export function personalNotes(notes: string): NoteEntry[] {
  const out: NoteEntry[] = [];
  for (const entry of parseNotes(notes)) {
    let text = entry.text;
    if (text.startsWith("Task created.")) text = text.slice("Task created.".length).trim();
    if (!text || AUTOMATIC.some((pattern) => pattern.test(text))) continue;
    const last = out[out.length - 1];
    if (last && last.text === text && last.author === entry.author) continue; // a double-submitted note
    out.push({ ...entry, text });
  }
  return out;
}

type TaskLike = { id: string; stepId: string; projectId: string; notes: string };

export type PastLaunch<T> = { task: T; notes: NoteEntry[] };

/**
 * The other projects' tasks made from the same step that have notes people typed,
 * newest note first, at most `limit` projects.
 */
export function notesFromOtherLaunches<T extends TaskLike>(task: TaskLike, tasks: T[], limit = 3): PastLaunch<T>[] {
  if (!task.stepId) return [];
  return tasks
    .filter((t) => t.stepId === task.stepId && t.id !== task.id && t.projectId !== task.projectId)
    .map((t) => ({ task: t, notes: personalNotes(t.notes).reverse() }))
    .filter((p) => p.notes.length > 0)
    .sort((a, b) => (b.notes[0].date || "").localeCompare(a.notes[0].date || ""))
    .slice(0, limit);
}
