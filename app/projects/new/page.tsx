import { getViewer } from "@/lib/access";
import { creationBlockedReason, loadProjectOptions } from "@/lib/airtable/generate-project";
import { loadAppData } from "@/lib/airtable/load-app-data";
import LoadError from "../../_components/load-error";
import { createProject } from "./actions";

export const dynamic = "force-dynamic";

// Stage 2: an Admin creates a project from a profile and a Day 1 date.
// The server action checks everything again; this page only decides what to show.
export default async function NewProjectPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { saved, error } = await searchParams;

  const blocked = creationBlockedReason();
  if (blocked) {
    return (
      <main>
        <h2>Create a project</h2>
        <p>{blocked}</p>
      </main>
    );
  }

  let data;
  let options;
  try {
    data = await loadAppData();
    options = await loadProjectOptions();
  } catch (loadError) {
    return <LoadError error={loadError} />;
  }

  const viewer = await getViewer(data.users);
  if (!viewer || viewer.userType !== "Admin") {
    return (
      <main>
        <h2>Create a project</h2>
        <p>Only Admins can create projects. Choose an Admin from the “Viewing as” menu.</p>
      </main>
    );
  }

  return (
    <main>
      <h2>Create a project</h2>
      <p className="muted">
        Pick a site, a profile and the program&apos;s Day 1. The app creates the project and one
        task for every step in the profile, with its due date and roles. This writes to the
        development Airtable base.
      </p>

      {saved && <div className="notice">{saved}</div>}
      {error && <div className="error">{error}</div>}

      {options.templates.length === 0 ? (
        <p className="empty">No active profile has steps yet.</p>
      ) : (
        <form action={createProject} className="project-form">
          <table className="facts">
            <tbody>
              <tr>
                <th>
                  <label htmlFor="siteId">Site</label>
                </th>
                <td>
                  <select id="siteId" name="siteId" required defaultValue="">
                    <option value="" disabled>
                      Choose a site…
                    </option>
                    {options.sites.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
              <tr>
                <th>
                  <label htmlFor="templateId">Profile</label>
                </th>
                <td>
                  <select id="templateId" name="templateId" required defaultValue="">
                    <option value="" disabled>
                      Choose a profile…
                    </option>
                    {options.templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.stepCount} steps)
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
              <tr>
                <th>
                  <label htmlFor="startDate">Day 1</label>
                </th>
                <td>
                  <input id="startDate" name="startDate" type="date" required />
                </td>
              </tr>
            </tbody>
          </table>
          <button type="submit" className="button-primary">
            Create project and tasks
          </button>
          <p className="muted small">
            Submitting the same site, profile and Day 1 again does not create duplicates. It only
            adds tasks that are missing.
          </p>
        </form>
      )}
    </main>
  );
}
