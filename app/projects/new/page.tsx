import Link from "next/link";
import { getViewer } from "@/lib/access";
import { creationBlockedReason, loadProjectOptions } from "@/lib/airtable/generate-project";
import { loadAppData } from "@/lib/airtable/load-app-data";
import { loadSites } from "@/lib/airtable/sites";
import { parseFilterDate } from "@/lib/task-filters";
import LoadError from "../../_components/load-error";
import LocationFields from "../../_components/location-fields";
import ProfileSteps from "../../_components/profile-steps";
import { createProject } from "./actions";
import Toast from "@/app/_components/toast";
import CreateButton from "./create-button";
import { LiveLaunchCheck } from "@/app/_components/launch-check";
import { isIsoDate } from "@/lib/dates";
import { projectLabel } from "@/lib/project-label";
import Breadcrumbs from "@/app/_components/breadcrumbs";

export const dynamic = "force-dynamic";
export const metadata = { title: "Create a project" };

// Stage 2: an Admin creates a project from a profile and a Day 1 date.
// The server action checks everything again; this page only decides what to show.
export default async function NewProjectPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string; existing?: string; created?: string; city?: string; state?: string; venue?: string; templateId?: string; startDate?: string }>;
}) {
  const { saved, error, existing, created, city = "", state = "", venue = "", templateId = "", startDate = "" } = await searchParams;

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
  let sites;
  try {
    data = await loadAppData();
    options = await loadProjectOptions();
    sites = await loadSites();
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
      <Breadcrumbs items={[{ label: "Projects", href: "/projects" }]} />
      <h2>Create a project</h2>
      {/* One sentence (Nov 29, Carmen). */}
      <p className="muted">
        Enter the location, pick a task template and Day 1, and the app creates the project with a task for every step you keep.
      </p>

      {saved && <Toast>{saved}</Toast>}
      {created && data.projects.some(p => p.id === created) && <div className="project-actions">
        <Link className="button-primary" href={`/projects/${created}`}>View the new project</Link>
      </div>}
      {existing && data.projects.some(p => p.id === existing) && <div className="duplicate-project-choice">
        <p>View the existing project to review its tasks and add any extra tasks you need, or skip without making changes.</p>
        <div className="project-actions"><Link className="button-primary" href={`/projects/${existing}`}>View project details</Link><Link className="button-secondary" href="/my-work">Skip</Link></div>
      </div>}
      {error && <div className="error">{error}</div>}

      {(
        <form action={createProject} className="project-form">
          <table className="facts">
            <tbody>
              <tr>
                <th>Location</th>
                <td>
                  <LocationFields sites={sites} defaults={{ city, state, venue }} askConfirm={Boolean(error?.startsWith("Did you mean"))} />
                  <p className="muted small">Type a new place, or click an existing site. New sites are added automatically.</p>
                </td>
              </tr>
              <tr>
                <th>
                  <label htmlFor="templateId">Task template</label>
                </th>
                <td>
                  <ProfileSteps templates={options.templates} defaultTemplateId={templateId} />
                </td>
              </tr>
              <tr>
                <th>
                  <label htmlFor="startDate">Day 1</label>
                </th>
                <td>
                  {/* A date picker sends "YYYY-MM-DD"; the server also accepts MM/DD/YYYY (Nov 29, Carmen). */}
                  <input id="startDate" name="startDate" type="date" required defaultValue={parseFilterDate(startDate)} />
                  <LiveLaunchCheck
                    templates={options.templates.map((t) => ({ id: t.id, steps: t.steps.map((s) => ({ id: s.id, days: s.days })) }))}
                    others={data.tasks
                      .filter((t) => t.projectActive && t.status !== "done" && isIsoDate(t.dueDate))
                      .map((t) => ({ dueDate: t.dueDate, projectId: t.projectId, projectLabel: projectLabel(t) }))}
                    today={data.today}
                  />
                </td>
              </tr>
            </tbody>
          </table>
          <CreateButton />
          <p className="muted small">
            Submitting the same location, template and Day 1 again keeps the existing project and its tasks unchanged.
          </p>
        </form>
      )}
    </main>
  );
}
