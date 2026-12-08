import { Fragment } from "react";
import Link from "next/link";
import { requireViewer } from "@/lib/access";
import { loadAppData, type AppUser } from "@/lib/airtable/load-app-data";
import { USER_STATUSES, USER_TYPES } from "@/lib/user-admin";
import LoadError from "../_components/load-error";
import { createRole, createUser, deleteRole, renameRole, updateUser } from "./actions";
import Toast from "@/app/_components/toast";
import SubmitButton from "@/app/_components/submit-button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Users" };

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
  const viewer = await requireViewer(data.users);
  if (viewer.userType !== "Admin") {
    return <main><h2>Users</h2><p>Only Admins can manage users.</p></main>;
  }

  const roleName = new Map(data.roles.map((r) => [r.id, r.name]));
  const users = [...data.users].sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));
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
        <div className="user-form-row">
        <label>First name<input name="firstName" required maxLength={100} defaultValue={u?.firstName || ""} /></label>
        <label>Last name<input name="lastName" maxLength={100} defaultValue={u?.lastName || ""} /></label>
        <label>Email (used to sign in with Google; leave empty if this person does not sign in)<input name="email" type="email" maxLength={254} defaultValue={u?.email || ""} /></label>
        </div>
        <div className="user-form-row">
        <label>Access
          <select name="userType" required defaultValue={u?.userType || ""}>
            <option value="" disabled>Choose…</option>
            {USER_TYPES.map((t) => <option key={t} value={t}>{ACCESS_HELP[t] || t}</option>)}
          </select>
        </label>
        <label>Status
          <select name="status" defaultValue={u ? (u.active ? "Active" : "Inactive") : "Active"}>
            {USER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        </div>
        <fieldset className="checkbox-group">
          <legend>Job title (tasks for this job show on their My work)</legend>
          {data.roles.map((r) => (
            <label key={r.id}><input type="checkbox" name="roleId" value={r.id} defaultChecked={u?.roleIds.includes(r.id)} />{r.name}</label>
          ))}
        </fieldset>
        {(!u || u.userType === "Staff") && leaders.length > 0 && <fieldset className="checkbox-group">
          <legend>Reports to (Staff only: these leaders can help with their tasks)</legend>
          {leaders.map((l) => (
            <label key={l.id}><input type="checkbox" name="reportsTo" value={l.id} defaultChecked={u?.managedByIds.includes(l.id)} />{l.name}</label>
          ))}
        </fieldset>}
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
      {saved && <Toast>{saved}</Toast>}
      {error && <div className="error" role="alert">{error}</div>}

      <details className="fold">
        <summary>Add a user</summary>
        <form action={createUser} className="user-form">
          {fields()}
          <div className="user-form-actions">
            <SubmitButton pendingText="Adding…">Add user</SubmitButton>
          </div>
        </form>
      </details>

      {/* Each person is one row; "Edit" opens their form in a full-width row underneath,
          so the fields are not squeezed into the Name column (Nov 22, Cecilia Ye). */}
      {/* Narrow windows scroll the table sideways instead of squeezing names to one letter per line (Dec 7, from Bonnie's test). */}
      <div className="users-table-wrap">
        <table className="users-table">
          <colgroup>
            <col className="c-name" /><col className="c-email" /><col className="c-access" />
            <col className="c-job" /><col className="c-reports" /><col className="c-status" /><col className="c-edit" />
          </colgroup>
          <thead>
            <tr><th>Name</th><th>Email</th><th>Access</th><th>Job title</th><th>Reports to</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <Fragment key={u.id}>
                <tr id={u.id} className={u.active ? (open === u.id ? "row-editing" : "") : "muted"}>
                  <td><strong>{u.name}</strong>{u.id === viewer.id ? <span className="muted small"> (you)</span> : null}</td>
                  <td className="small email-cell" title={u.email || undefined}>{u.email || <span className="muted">No email (cannot sign in)</span>}</td>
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
                  <td className="num">
                    {open === u.id
                      ? <Link href="/users" className="button-secondary button-small">Close</Link>
                      : <Link href={`/users?open=${u.id}#${u.id}`} className="button-secondary button-small">Edit</Link>}
                  </td>
                </tr>
                {open === u.id && (
                  <tr className="edit-row">
                    <td colSpan={7}>
                      <form action={updateUser} className="user-form">
                        <input type="hidden" name="userId" value={u.id} />
                        {fields(u)}
                        <div className="user-form-actions">
                          <SubmitButton>Save {u.name}</SubmitButton>
                          <Link href="/users" className="button-secondary">Cancel</Link>
                        </div>
                      </form>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      <details className="fold">
      <summary>Job titles</summary>
      <p className="muted">
        A job title says who a task is for (for example Program Manager). Template steps and tasks are assigned to job
        titles, and everyone with that title sees them. Renaming a title updates it everywhere. A title can be deleted
        only when no person, template step or task uses it. (Saved in the Airtable Roles table.)
      </p>
      <form action={createRole} className="inline-form">
        <input name="roleName" required maxLength={100} placeholder="New job title" aria-label="New job title" />
        <SubmitButton pendingText="Adding…">Add job title</SubmitButton>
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
                  <SubmitButton className="button-secondary button-small">Rename</SubmitButton>
                </form>
              </td>
              <td>
                <form action={deleteRole}>
                  <input type="hidden" name="roleId" value={r.id} />
                  <SubmitButton className="button-danger button-small" pendingText="Deleting…">Delete</SubmitButton>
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
