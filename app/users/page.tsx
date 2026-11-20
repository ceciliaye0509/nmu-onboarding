import { getViewer } from "@/lib/access";
import { loadAppData, type AppUser } from "@/lib/airtable/load-app-data";
import { USER_STATUSES, USER_TYPES } from "@/lib/user-admin";
import LoadError from "../_components/load-error";
import { createRole, createUser, deleteRole, renameRole, updateUser } from "./actions";
import { managementOpen } from "@/lib/management";
import Toast from "@/app/_components/toast";

export const dynamic = "force-dynamic";

// Users page (Admin only, Nov 11, Carmen): add people, change their user type,
// roles and email, and deactivate them. Nobody is deleted here.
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

  const fields = (u?: AppUser) => {
    return (
      <>
        <label>First name<input name="firstName" required maxLength={100} defaultValue={u?.firstName || ""} /></label>
        <label>Last name<input name="lastName" maxLength={100} defaultValue={u?.lastName || ""} /></label>
        <label>Email (used to sign in with Google)<input name="email" type="email" required maxLength={254} defaultValue={u?.email || ""} /></label>
        <label>User type
          <select name="userType" required defaultValue={u?.userType || ""}>
            <option value="" disabled>Choose…</option>
            {USER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <fieldset className="template-roles">
          <legend>Roles</legend>
          {data.roles.map((r) => (
            <label key={r.id}><input type="checkbox" name="roleId" value={r.id} defaultChecked={u?.roleIds.includes(r.id)} />{r.name}</label>
          ))}
        </fieldset>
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
        to Inactive: they can no longer sign in, and their tasks and history stay. You cannot deactivate yourself or
        change your own user type, and at least one active Admin must remain ({activeAdmins} now).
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
          <tr><th>Name</th><th>Email</th><th>User type</th><th>Roles</th><th>Status</th></tr>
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
              <td>{u.roleIds.map((id) => roleName.get(id) || "Unknown role").join(", ") || "—"}</td>
              <td>{u.active ? "Active" : "Inactive"}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Roles</h3>
      <p className="muted">
        Roles say who a task is for (for example Program Manager). They are saved in the Airtable Roles table. Renaming a
        role updates it everywhere it is used. A role can be deleted only when no person, template step or task uses it.
      </p>
      <form action={createRole} className="inline-form">
        <input name="roleName" required maxLength={100} placeholder="New role name" aria-label="New role name" />
        <button type="submit" className="button-primary" disabled={blocked}>Add role</button>
      </form>
      <table>
        <thead>
          <tr><th>Role</th><th>People</th><th>Open and done tasks</th><th>Rename</th><th>Delete</th></tr>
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
    </main>
  );
}
