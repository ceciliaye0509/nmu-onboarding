import "server-only";

// Admin changes (creating and deleting projects, changing Day 1, task details,
// templates, users and teams) stay local-development only until Google sign-in
// exists (CLAUDE.md). For the sponsor test, setting ALLOW_ADMIN_ON_LIVE=true in
// Netlify opens them on the live site too (Decided Nov 12, Team 5). The usual
// permission checks still apply: only Admins (and Leadership for their own team)
// can use them. Delete the variable in Netlify to close them again.
export function managementOpen(): boolean {
  return process.env.NODE_ENV === "development" || process.env.ALLOW_ADMIN_ON_LIVE === "true";
}
