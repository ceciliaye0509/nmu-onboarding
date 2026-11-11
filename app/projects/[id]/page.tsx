import Link from "next/link";
import { canCreateTaskForOwner, canOpenProjectsPage, canViewProject, getViewer } from "@/lib/access";
import { loadAppData } from "@/lib/airtable/load-app-data";
import { dueDateFrom, formatDate, isIsoDate } from "@/lib/dates";
import { describeShift } from "@/lib/day-one";
import { loadTemplates } from "@/lib/templates/data";
import FilteredTasks from "../../_components/filtered-tasks";
import LoadError from "../../_components/load-error";
import AddTaskForm, { type TaskPreset } from "./add-task-form";
import DeleteProjectForm from "./delete-project-form";
import SaveTemplateForm from "./save-template-form";
import EditLocationForm from "./edit-location-form";
import MoveDayOneForm from "./move-day-one-form";
import { loadSites } from "@/lib/airtable/sites";
import { summarizeProjectTasks } from "@/lib/project-deletion";
import { hasSignInCredentials } from "@/lib/auth-options";

export const dynamic = "force-dynamic";

export default async function ProjectPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; skipped?: string; added?: string; moved?: string; kept?: string; shift?: string }> }) {
  const { id } = await params;
  const { saved, skipped, added, moved, kept, shift } = await searchParams;
  let data;
  try { data = await loadAppData(); }
  catch (error) { return <LoadError error={error} />; }
  const viewer = await getViewer(data.users);
  const project = data.projects.find(p => p.id === id);
  if (!viewer || !project || !canViewProject(viewer, id, data.tasks, data.users)) return <main>
    <h2>Project details</h2><p>This project was not found, or you don’t have access to it.</p>
    <Link href="/my-work">Back to My work</Link>
  </main>;
  const tasks = data.tasks.filter(t => t.projectId === id);
  // Management forms need real sign-in on this server; each action checks permissions again.
  const signInReady = hasSignInCredentials();
  const owners = data.users.filter(u => u.active && canCreateTaskForOwner(viewer, u, id, data.tasks));
  let presets: TaskPreset[] = [];
  if (owners.length > 0) {
    try {
      const templates = await loadTemplates();
      presets = templates.templates.filter(t => t.status === "Active").flatMap(t => t.steps.map((s, i) => {
        const date = isIsoDate(project.startDate) && s.days !== null ? dueDateFrom(project.startDate, s.days) : "";
        return { id: `${t.id}:${s.key}`, label: `${t.name} · ${i + 1}. ${s.name}`, name: s.name, dueDate: date ? `${date.slice(5, 7)}/${date.slice(8, 10)}/${date.slice(0, 4)}` : "", category: s.category, note: s.description };
      }));
    } catch { /* A broken preset must not prevent reviewing a project or adding a manual task. */ }
  }
  const done = tasks.filter(t => t.status === "done").length;
  const history = tasks.filter(t => t.notes || t.completedDate).sort((a, b) => b.completedDate.localeCompare(a.completedDate));
  return <main>
    <p><Link href={canOpenProjectsPage(viewer) ? "/projects" : "/my-work"}>← {canOpenProjectsPage(viewer) ? "Projects" : "My work"}</Link></p>
    <h2>{project.name}</h2>
    {saved === "location" && <p className="notice" role="status">Location updated.</p>}
    {saved === "day1" && <p className="notice" role="status">Day 1 changed. {Number(moved) || 0} open task(s) moved {describeShift(Number(shift) || 0)}; {Number(kept) || 0} completed task(s) kept their dates.</p>}
    {saved === "template" && <p className="notice" role="status">Saved as a new template. It is now in the Profile list.{Number(skipped) > 0 ? ` ${Number(skipped)} task(s) without a due date were left out.` : ""}</p>}
    {saved === "tasks-added" && <p className="notice" role="status">Added {Number(added) || 0} task(s).{Number(skipped) > 0 ? ` ${Number(skipped)} already in this project were skipped.` : ""}</p>}
    {saved === "task-added" && <p className="notice" role="status">Task added to this project. The template was kept.</p>}
    <table className="facts"><tbody>
      <tr><th>Template</th><td>{project.templateName || "—"}</td></tr>
      <tr><th>Day 1</th><td>{formatDate(project.startDate)}</td></tr>
      <tr><th>Program</th><td>{project.program || "Not set"}</td></tr>
      <tr><th>State / City</th><td>{project.state || "Not set"} / {project.city || "Not set"}</td></tr>
      <tr><th>Status</th><td>{project.status}</td></tr>
      <tr><th>Progress</th><td>{done} of {tasks.length} tasks done</td></tr>
    </tbody></table>
    {project.driveFolder && <p><a href={project.driveFolder} target="_blank" rel="noreferrer">Project Drive folder</a></p>}
    {owners.length > 0 && (signInReady
      ? <AddTaskForm key={`${viewer.id}:${id}:${tasks.length}`} projectId={id} defaultOwnerId={owners.find(u => u.id === viewer.id)?.id || owners[0].id} users={owners.map(u => ({ id: u.id, name: u.name }))} categories={tasks.map(t => t.category)} presets={presets} ownTasksOnly={viewer.userType === "Staff"} />
      : <p className="notice">Adding tasks is turned off because sign-in is not set up on this server.</p>)}
    {viewer.userType === "Admin" && isIsoDate(project.startDate) && (signInReady
      ? <MoveDayOneForm key={project.startDate} projectId={id} currentDayOne={project.startDate} openTasks={tasks.filter(t => t.status !== "done" && isIsoDate(t.dueDate)).length} completedTasks={tasks.filter(t => t.status === "done" && isIsoDate(t.dueDate)).length} />
      : <p className="notice">Changing Day 1 is turned off because sign-in is not set up on this server.</p>)}
    {viewer.userType === "Admin" && (signInReady
      ? <EditLocationForm projectId={id} program={project.program} state={project.state} city={project.city} sites={await loadSites()} />
      : <p className="notice">Changing a project&apos;s location is turned off because sign-in is not set up on this server.</p>)}
    {viewer.userType === "Admin" && (signInReady
      ? <SaveTemplateForm projectId={id} usable={tasks.filter(t => isIsoDate(t.dueDate)).length} left={tasks.filter(t => !isIsoDate(t.dueDate)).map(t => t.name)} />
      : <p className="notice">Saving templates is turned off because sign-in is not set up on this server.</p>)}
    {viewer.userType === "Admin" && (signInReady
      ? <DeleteProjectForm projectId={id} projectName={project.name} {...summarizeProjectTasks(tasks)} />
      : <p className="notice">Deleting projects is turned off because sign-in is not set up on this server.</p>)}
    <h3>Project tasks</h3>
    <FilteredTasks key={`${viewer.id}:${id}`} tasks={tasks} today={data.today} showProject={false} showCompleted scope="project tasks" />
    <section><h3>Notes and completion history</h3>
      {history.length ? history.map(task => <details className="overdue-details" key={task.id}>
        <summary>{task.name}{task.completedDate ? ` · Done ${formatDate(task.completedDate)}` : " · Notes"}</summary>
        {task.completedDate && <p>Completed on {formatDate(task.completedDate)}{task.completedByName ? ` by ${task.completedByName}` : ""}.</p>}
        {task.notes && <p className="notes prewrap">{task.notes}</p>}
        <Link href={`/tasks/${task.id}`}>View task details</Link>
      </details>) : <p className="muted">No notes or completed tasks yet.</p>}
    </section>
  </main>;
}
