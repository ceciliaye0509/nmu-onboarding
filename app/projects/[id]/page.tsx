import Link from "next/link";
import { notFound } from "next/navigation";
import { projectLabel } from "@/lib/project-label";
import { canCreateTaskForOwner, canOpenProjectsPage, canViewProject, getViewer } from "@/lib/access";
import { loadAppData } from "@/lib/airtable/load-app-data";
import { dueDateFrom, formatDate, isIsoDate } from "@/lib/dates";
import { describeShift } from "@/lib/day-one";
import { plural } from "@/lib/plural";
import { loadTemplates } from "@/lib/templates/data";
import FilteredTasks from "../../_components/filtered-tasks";
import LoadError from "../../_components/load-error";
import ActionPanels from "./action-panels";
import { BulkStepsForm, SingleTaskForm, type TaskPreset } from "./add-task-form";
import DeleteProjectForm from "./delete-project-form";
import ProjectDetailsForm from "./project-details-form";
import SaveTemplateForm from "./save-template-form";
import ProjectTimeline from "./project-timeline";
import { projectTimeline } from "@/lib/project-timeline";
import { loadSites } from "@/lib/airtable/sites";
import { summarizeProjectTasks } from "@/lib/project-deletion";
import { managementOpen } from "@/lib/management";
import Toast from "@/app/_components/toast";
import Breadcrumbs from "@/app/_components/breadcrumbs";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  try {
    const data = await loadAppData();
    const project = data.projects.find((p) => p.id === id);
    return { title: project ? projectLabel(project) : "Project" };
  } catch {
    return { title: "Project" };
  }
}

export default async function ProjectPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; skipped?: string; added?: string; moved?: string; kept?: string; shift?: string; loc?: string; show?: string }> }) {
  const { id } = await params;
  const { saved, skipped, added, moved, kept, shift, loc, show } = await searchParams;
  let data;
  try { data = await loadAppData(); }
  catch (error) { return <LoadError error={error} />; }
  const viewer = await getViewer(data.users);
  const project = data.projects.find(p => p.id === id);
  // A project that does not exist (wrong link, or deleted) shows the 404 page (app/not-found.tsx).
  if (!project) notFound();
  if (!viewer || !canViewProject(viewer, id, data.tasks, data.users)) return <main>
    <h2>Project details</h2><p>This project was not found, or you don’t have access to it.</p>
    <Link href="/my-work">Back to My work</Link>
  </main>;
  const tasks = data.tasks.filter(t => t.projectId === id);
  const owners = data.users.filter(u => u.active && canCreateTaskForOwner(viewer, u, id, data.tasks));
  let presets: TaskPreset[] = [];
  if (owners.length > 0) {
    try {
      const templates = await loadTemplates();
      presets = templates.templates.filter(t => t.status === "Active").flatMap(t => t.steps.map((s, i) => {
        const date = isIsoDate(project.startDate) && s.days !== null ? dueDateFrom(project.startDate, s.days) : "";
        return { id: `${t.id}:${s.key}`, label: `${t.name} · ${i + 1}. ${s.name}`, name: s.name, dueDate: date /* "YYYY-MM-DD" for the date picker in Add a task (Nov 29, Carmen) */, category: s.category, note: s.description };
      }));
    } catch { /* A broken preset must not prevent reviewing a project or adding a manual task. */ }
  }
  const done = tasks.filter(t => t.status === "done").length;
  const editDetails = viewer.userType === "Admin" && managementOpen() && isIsoDate(project.startDate);
  const addProps = owners.length ? { projectId: id, defaultOwnerId: owners.find(u => u.id === viewer.id)?.id || owners[0].id, users: owners.map(u => ({ id: u.id, name: u.name })), categories: tasks.map(t => t.category), presets, ownTasksOnly: viewer.userType === "Staff" } : null;
  const timeline = projectTimeline(tasks, project.startDate, data.today);
  const history = tasks.filter(t => t.notes || t.completedDate).sort((a, b) => b.completedDate.localeCompare(a.completedDate));
  return <main>
    <Breadcrumbs items={[canOpenProjectsPage(viewer) ? { label: "Projects", href: "/projects" } : { label: "My work", href: "/my-work" }]} />
    <h2 className="title-name">{projectLabel(project)}</h2>
    <p className="muted title-sub">{[project.city && project.state ? `${project.city}, ${project.state}` : "", project.startDate ? `Day 1 ${formatDate(project.startDate)}` : ""].filter(Boolean).join(" · ")}</p>
    {saved === "details" && <Toast>
      {loc === "1" ? "Location updated. " : ""}
      {shift ? `Day 1 changed: ${plural(Number(moved) || 0, "open task")} moved ${describeShift(Number(shift) || 0)}; ${plural(Number(kept) || 0, "completed task")} kept ${Number(kept) === 1 ? "its date" : "their dates"}.` : ""}
    </Toast>}
    {saved === "template" && <Toast>Saved as a new template. It is now in the Task template list.{Number(skipped) > 0 ? ` ${plural(Number(skipped), "task")} without a due date ${Number(skipped) === 1 ? "was" : "were"} left out.` : ""}</Toast>}
    {saved === "tasks-added" && <Toast>Added {plural(Number(added) || 0, "task")}.{Number(skipped) > 0 ? ` ${Number(skipped)} already in this project were skipped.` : ""}</Toast>}
    {saved === "task-added" && <Toast>Task added to this project. The template was kept.</Toast>}
    {saved === "task-deleted" && <Toast>Task deleted. The template and the other tasks were kept.</Toast>}
    {/* Project details (Nov 17): Admins edit location and Day 1 in one form; everyone else reads them.
        Nov 30 (Cecilia Ye): the venue is the title and "City, ST · Day 1" sits under it, so the table keeps
        only template, status and progress; Admins open the form with Edit project details, so it no
        longer fills half the screen before the task list. */}
    <table className="facts"><tbody>
      <tr><th>Template</th><td>{project.templateName || "—"}</td></tr>
      <tr><th>Status</th><td>{project.status}</td></tr>
      <tr><th>Progress</th><td>{done} of {tasks.length} tasks done</td></tr>
    </tbody></table>
    {timeline && <section className="timeline-section">
      <h3>Timeline</h3>
      <ProjectTimeline timeline={timeline} dayOne={project.startDate} />
    </section>}
    {project.driveFolder && <p><a href={project.driveFolder} target="_blank" rel="noreferrer">Project Drive folder</a></p>}
    {editDetails && <ActionPanels key={`details:${project.startDate}:${project.program}:${project.city}:${project.state}`} panels={[{ key: "details", label: "Edit project details", node: <ProjectDetailsForm key={`${project.startDate}:${project.program}:${project.city}:${project.state}`} projectId={id} program={project.program} state={project.state} city={project.city} currentDayOne={project.startDate} sites={await loadSites()} openTasks={tasks.filter(t => t.status !== "done" && isIsoDate(t.dueDate)).length} completedTasks={tasks.filter(t => t.status === "done" && isIsoDate(t.dueDate)).length} /> }]} />}
    {viewer.userType === "Admin" && !managementOpen() && <p className="notice">Editing a project is available in local development until secure sign-in is added.</p>}

    <h3>Project tasks</h3>
    {owners.length > 0 && (managementOpen()
      ? <ActionPanels key={`${viewer.id}:${id}:${tasks.length}`} panels={[
          { key: "one", label: "Add a task", node: <SingleTaskForm {...addProps!} /> },
          ...(presets.length ? [{ key: "steps", label: "Add template steps", node: <BulkStepsForm {...addProps!} /> }] : []),
        ]} />
      : <p className="notice">Adding tasks is available in local development until secure sign-in is added.</p>)}
    <FilteredTasks key={`${viewer.id}:${id}`} tasks={tasks} today={data.today} showProject={false} showCompleted scope="project tasks" startWithOverdue={show === "overdue"} />
    <section><h3>Notes and completion history</h3>
      {history.length ? history.map(task => <details className="fold" key={task.id}>
        <summary>{task.name}{task.completedDate ? ` · Done ${formatDate(task.completedDate)}` : " · Notes"}</summary>
        {task.completedDate && <p>Completed on {formatDate(task.completedDate)}{task.completedByName ? ` by ${task.completedByName}` : ""}.</p>}
        {task.notes && <p className="notes prewrap">{task.notes}</p>}
        <Link href={`/tasks/${task.id}`}>View task details</Link>
      </details>) : <p className="muted">No notes or completed tasks yet.</p>}
    </section>
    {viewer.userType === "Admin" && managementOpen() && <ActionPanels title="Other actions" panels={[
      { key: "template", label: "Save as template", node: <SaveTemplateForm projectId={id} usable={tasks.filter(t => isIsoDate(t.dueDate)).length} left={tasks.filter(t => !isIsoDate(t.dueDate)).map(t => t.name)} /> },
      { key: "delete", label: "Delete project", node: <DeleteProjectForm projectId={id} projectName={projectLabel(project)} {...summarizeProjectTasks(tasks)} /> },
    ]} />}
  </main>;
}
