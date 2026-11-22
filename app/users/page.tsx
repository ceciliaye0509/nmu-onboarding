import { getViewer } from "@/lib/access";
import { loadAppData, type AppUser } from "@/lib/airtable/load-app-data";
import { USER_STATUSES, USER_TYPES } from "@/lib/user-admin";
import LoadError from "../_components/load-error";
import { createRole, createUser, deleteRole, renameRole, updateUser } from "./actions";
import { managementOpen } from "@/lib/management";
import Toast from "@/app/_components/toast";

export const dynamic = "force-dynamic";

// Users page (Admin only, Nov 11, Carmen): add people, change their access,
// job titles and email, and deactivate them. Nobody is deleted here.
// Nov 22 (Cecilia Ye, PM view): "User type" is shown as Access, "Roles" as Job
// title, and Reports to (Users > Managed By) is edited here instead of on a
// separate Who manages whom page. The stored values do not change.
export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string; open?: string }>;
}) {
  const { saved, error, open } = await searchParams;
  let data;
  try {
    data = await loadAppData();
  } catch (loadError) {
    return <LoadError error={loadError} />;
  }
  const viewer = await getViewer(data.users);
  if (viewer?.userType !== "Admin") {
    return <main><h2>Users</h2><p>Only Admins can manage users.</p></main>;
  }

  const roleName = new Map(data.roles.map((r) => [r.id, r.name]));
  const users = [...data.users].sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));
  const blocked = !managementOpen();
  const activeAdmins = data.users.filter((u) => u.active && u.userType === "Admin").length;
  const leaders = data.users.filter((u) => u.active && u.userType === "Leadership").sort((a, b) => a.name.localeCompare(b.name));
  const nameOf = new Map(data.users.map((u) => [u.id, u.name]));
  const ACCESS_HELP: Record<string, string> = {
    Admin: "Admin — can change everything",
    Leadership: "Leadership — sees everything, updates tasks of the staff who report to them",
    Staff: "Staff — sees everything, updates only their own tasks",
  };

  const fields = (u?: AppUser) => {
    return (
      <>
        <label>First name<input name="firstName" required maxLength={100} defaultValue={u?.firstName || ""} /></label>
        <label>Last name<input name="lastName" maxLength={100} defaultValue={u?.lastName || ""} /></label>
        <label>Email (used to sign in with Google)<input name="email" type="email" required maxLength={254} defaultValue={u?.email || ""} /></label>
        <label>Access
          <select name="userType" required defaultValue={u?.userType || ""}>
            <option value="" disabled>Choose…</option>
            {USER_TYPES.map((t) => <option key={t} value={t}>{ACCESS_HELP[t] || t}</option>)}
          </select>
        </label>
        <fieldset className="template-roles">
          <legend>Job title (tasks for this job show on their My work)</legend>
          {data.roles.map((r) => (
            <label key={r.id}><input type="checkbox" name="roleId" value={r.id} defaultChecked={u?.roleIds.includes(r.id)} />{r.name}</label>
          ))}
        </fieldset>
        {(!u || u.userType === "Staff") && leaders.length > 0 && <fieldset className="template-roles">
          <legend>Reports to (Staff only: these leaders can help with their tasks)</legend>
          {leaders.map((l) => (
            <label key={l.id}><input type="checkbox" name="reportsTo" value={l.id} defaultChecked={u?.managedByIds.includes(l.id)} />{l.name}</label>
          ))}
        </fieldset>}
        <label>Status
          <select name="status" defaultValue={u ? (u.active ? "Active" : "Inactive") : "Active"}>
            {USER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </>
    );
  };

  return (
    <main>
      <h2>Users</h2>
      <p className="muted">
        Everyone who can sign in. People sign in with the Google account for their email. To remove someone, set them
        to Inactive: they can no longer sign in, and their tasks and history stay. Click a name to edit their access,
        job title and who they report to. You cannot deactivate yourself or change your own access, and at least one
        active Admin must remain ({activeAdmins} now).
      </p>
      {blocked && <p className="notice">User changes are available in local development until secure sign-in is added.</p>}
      {saved && <Toast>{saved}</Toast>}
      {error && <div className="error" role="alert">{error}</div>}

      <details className="overdue-details">
        <summary>Add a user</summary>
        <form action={createUser} className="project-form">
          {fields()}
          <button type="submit" className="button-primary" disabled={blocked}>Add user</button>
        </form>
      </details>

      <table>
        <thead>
          <tr><th>Name</th><th>Email</th><th>Access</th><th>Job title</th><th>Reports to</th><th>Status</th></tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className={u.active ? "" : "muted"}>
              <td>
                <details open={open === u.id}>
                  <summary>{u.name}{u.id === viewer.id ? " (you)" : ""}</summary>
                  <form action={updateUser} className="project-form">
                    <input type="hidden" name="userId" value={u.id} />
                    {fields(u)}
                    <button type="submit" className="button-primary" disabled={blocked}>Save</button>
                  </form>
                </details>
              </td>
              <td>{u.email || <span className="muted">No email (cannot sign in)</span>}</td>
              <td>{u.userType || "—"}</td>
              <td>{u.roleIds.map((id) => roleName.get(id) || "Unknown job title").join(", ") || "—"}</td>
              <td>
                {u.userType === "Staff"
                  ? leaders.filter((l) => u.managedByIds.includes(l.id)).map((l) => l.name).join(", ") || <span className="muted">No one yet</span>
                  : u.userType === "Leadership"
                    ? <span className="muted small">Manages: {data.users.filter((s) => s.userType === "Staff" && s.managedByIds.includes(u.id)).map((s) => nameOf.get(s.id)).join(", ") || "no one yet"}</span>
                    : "—"}
              </td>
              <td>{u.active ? "Active" : "Inactive"}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <details className="overdue-details">
      <summary>Job titles</summary>
      <p className="muted">
        A job title says who a task is for (for example Program Manager). Template steps and tasks are assigned to job
        titles, and everyone with that title sees them. Renaming a title updates it everywhere. A title can be deleted
        only when no person, template step or task uses it. (Saved in the Airtable Roles table.)
      </p>
      <form action={createRole} className="inline-form">
        <input name="roleName" required maxLength={100} placeholder="New job title" aria-label="New job title" />
        <button type="submit" className="button-primary" disabled={blocked}>Add job title</button>
      </form>
      <table>
        <thead>
          <tr><th>Job title</th><th>People</th><th>Open and done tasks</th><th>Rename</th><th>Delete</th></tr>
        </thead>
        <tbody>
          {data.roles.map((r) => (
            <tr key={r.id}>
              <td>{r.name}</td>
              <td>{data.users.filter((u) => u.roleIds.includes(r.id)).length}</td>
              <td>{data.tasks.filter((t) => t.assignedRoleIds.includes(r.id)).length}</td>
              <td>
                <form action={renameRole} className="inline-form">
                  <input type="hidden" name="roleId" value={r.id} />
                  <input name="roleName" required maxLength={100} defaultValue={r.name} aria-label={`New name for ${r.name}`} />
                  <button type="submit" className="button-secondary" disabled={blocked}>Rename</button>
                </form>
              </td>
              <td>
                <form action={deleteRole}>
                  <input type="hidden" name="roleId" value={r.id} />
                  <button type="submit" className="button-secondary" disabled={blocked}>Delete</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </details>
    </main>
  );
}
