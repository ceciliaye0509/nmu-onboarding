// How a project is named on screen (Nov 30, Cecilia Ye): the venue, the same as the
// Projects page, instead of the stored Session name "03/15/2027 - Chicago IL - Venue".
// The city and Day 1 are shown next to it where they help. Falls back to the stored name.
export function projectLabel(project: { program?: string; name?: string; projectName?: string }): string {
  return (project.program || "").trim() || project.name || project.projectName || "No project";
}
