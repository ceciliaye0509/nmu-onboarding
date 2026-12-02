import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { projectLabel } from "@/lib/project-label";
import { notesFromOtherLaunches } from "@/lib/past-notes";
import { plural } from "@/lib/plural";

import { canAddNote, canAdministerTask, canEditTaskContent, canUpdateTask, canViewTask, getViewer, isAssigned } from "@/lib/access";
import { loadAppData } from "@/lib/airtable/load-app-data";
import { isEmail } from "@/lib/calendar-sync";
import { formatDate, isIsoDate } from "@/lib/dates";
import { googleCalendarUrl } from "@/lib/google-calendar";
import { calendarSyncConfigured } from "@/lib/google/sync-calendars";
import LoadError from "../../_components/load-error";
import { StatusBadge, assignedToLabel } from "../../_components/task-table";
import { addNote, markDone, reopenTask, saveLink } from "./actions";
import TaskFactsEditor from "./task-facts-editor";
import DeleteTaskForm from "./delete-task-form";
import { AttachmentUpload, DeleteAttachmentButton } from "./attachment-form";
import { formatFileSize } from "@/lib/attachments";
import { managementOpen } from "@/lib/management";
import Toast from "@/app/_components/toast";
import Breadcrumbs from "@/app/_components/breadcrumbs";
import SubmitButton from "@/app/_components/submit-button";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

// Browser tab title: the task name (loadAppData is shared with the page, so this reads Airtable once).
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  try {
    const data = await loadAppData();
    return { title: data.tasks.find((t) => t.id === id)?.name || "Task" };
  } catch {
    return { title: "Task" };
  }
}

// Task page: details, mark done / reopen, notes, link and history.
export default async function TaskPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { id } = await params;
  const { saved, error } = await searchParams;

  let data;
  try {
    data = await loadAppData();
  } catch (loadError) {
    return <LoadError error={loadError} />;
  }

  const viewer = await getViewer(data.users);
  const task = data.tasks.find((t) => t.id === id);
  const project = data.projects.find((p) => p.id === task?.projectId);

  if (!viewer) {
    return (
      <main>
        <p>Choose who you are from the “Viewing as” menu at the top right.</p>
      </main>
    );
  }
  // A task that does not exist (wrong link, or deleted) shows the 404 page (app/not-found.tsx).
  if (!task) notFound();
  if (!canViewTask(viewer, task, data.tasks, data.users)) {
    return (
      <main>
        <p>You don’t have access to this task.</p>
        <p>
          <Link href="/my-work">Back to My work</Link>
        </p>
      </main>
    );
  }

  const managementUsers = data.users; // Users → Managed By, for the Leadership team rule
  const mayUpdate = canUpdateTask(viewer, task, managementUsers);
  const mayEditContent = canEditTaskContent(viewer, task, managementUsers);
  const mayManage = canAdministerTask(viewer); // reassign, due date, name, type: Admin only
  const mayNote = canAddNote(viewer, task, data.tasks, managementUsers);
  const isDone = task.status === "done";
  const pastLaunches = notesFromOtherLaunches(task, data.tasks);

  // "Add to Google Calendar" (Nov 11, Carmen): everyone who can see the task,
  // open tasks with a due date only. The event links back to this page.
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") || requestHeaders.get("host") || "";
  const protocol = requestHeaders.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  const calendarUrl = isDone ? "" : googleCalendarUrl({
    name: task.name,
    dueDate: task.dueDate,
    projectName: task.projectName,
    taskUrl: host ? `${protocol}://${host}/tasks/${task.id}` : "",
  });
  // Automatic sync (Nov 19, Bonnie): once it is set up, the task is already on
  // the calendars of the people it is assigned to, so the manual button (which
  // would make a second, frozen copy) is replaced by who has it.
  const autoCalendar = calendarSyncConfigured();
  const calendarPeople = autoCalendar && isIsoDate(task.dueDate)
    ? data.users.filter((u) => u.active && u.userType && isEmail(u.email) && isAssigned(u, task)).map((u) => u.name)
    : [];

  return (
    <main className="task-page">
      <Breadcrumbs items={[
        { label: "Projects", href: "/projects" },
        { label: projectLabel(task), href: task.projectId ? `/projects/${task.projectId}` : undefined },
      ]} />

      {/* Just marked as done (Nov 30, Yurun): the message offers Undo for 10 seconds,
          which runs the same Reopen as the Reopen task button. */}
      {saved === "Marked as done." && isDone && mayUpdate ? (
        <Toast seconds={10}>
          Marked as done.{" "}
          <form action={reopenTask} className="toast-undo">
            <input type="hidden" name="taskId" value={task.id} />
            <SubmitButton className="button-small" pendingText="Undoing…">Undo</SubmitButton>
          </form>
        </Toast>
      ) : saved && <Toast>{saved}</Toast>}
      {error && <div className="error">{error}</div>}

      <div className="page-heading">
        <h2 className="title-name">{task.name}</h2>
        {mayUpdate && (
          <form action={isDone ? reopenTask : markDone} className="inline-form">
            <input type="hidden" name="taskId" value={task.id} />
            <SubmitButton className={isDone ? "button-secondary" : "button-primary"} pendingText={isDone ? "Reopening…" : "Marking as done…"}>
              {isDone ? "Reopen task" : "Mark as done"}
            </SubmitButton>
          </form>
        )}
      </div>
      {/* Dec 1 (Cecilia Ye): people who may only read this task are told why there are no buttons. */}
      {!mayUpdate && !mayNote && !mayManage && (
        <p className="muted small read-only-note">You can view this task. The people it is assigned to, the leaders who manage them and Admins can change it.</p>
      )}

      {mayManage && managementOpen() ? (
        <TaskFactsEditor
          key={`${task.id}:${task.name}:${task.dueDate}:${task.category}:${assignedToLabel(task)}`}
          task={task}
          users={data.users.filter(u => u.active).map(u => ({ id: u.id, name: u.name, roleIds: u.roleIds }))}
          roles={data.roles}
          categories={data.tasks.map(t => t.category)}
          status={<StatusBadge task={task} today={data.today} />}
          assignedLabel={assignedToLabel(task)}
          dayOne={<>{formatDate(project?.startDate || "")}
              {project?.driveFolder && (
                <>
                  {" · "}
                  <a href={project.driveFolder} target="_blank" rel="noreferrer">
                    Project Drive folder
                  </a>
                </>
              )}</>}
        />
      ) : (
      <table className="facts">
        <tbody>
          <tr>
            <th>Status</th>
            <td>
              <StatusBadge task={task} today={data.today} />
            </td>
          </tr>
          <tr>
            <th>Due date</th>
            <td>{formatDate(task.dueDate)}</td>
          </tr>
          <tr>
            <th>Assigned to</th>
            <td>{assignedToLabel(task)}</td>
          </tr>
          <tr>
            <th>Project Day 1</th>
            <td>
              {formatDate(project?.startDate || "")}
              {project?.driveFolder && (
                <>
                  {" · "}
                  <a href={project.driveFolder} target="_blank" rel="noreferrer">
                    Project Drive folder
                  </a>
                </>
              )}
            </td>
          </tr>
        </tbody>
      </table>
      )}


      {autoCalendar && isIsoDate(task.dueDate) && (
        <p className="muted small">
          {calendarPeople.length
            ? `On Google Calendar for ${calendarPeople.join(", ")} · updates automatically`
            : "Not on anyone's Google Calendar yet: the people assigned have no email in Admin → Users."}
        </p>
      )}

      {!autoCalendar && calendarUrl && (
        <p>
          <a href={calendarUrl} target="_blank" rel="noreferrer" className="button-secondary">
            Add to Google Calendar
          </a>{" "}
          <span className="muted small">Saves a copy in your own calendar. It does not update if the due date changes later.</span>
        </p>
      )}


      {task.longDescription && (
        <section>
          <h3>What to do</h3>
          <p className="prewrap">{task.longDescription}</p>
        </section>
      )}

      <section>
        <h3>Link</h3>
        {task.link ? (
          <p>
            <a href={task.link} target="_blank" rel="noreferrer">
              {task.link}
            </a>
          </p>
        ) : (
          <p className="muted small">No link yet.</p>
        )}
        {mayEditContent && (
          <form action={saveLink} className="inline-form">
            <input type="hidden" name="taskId" value={task.id} />
            <input
              type="url"
              name="link"
              defaultValue={task.link}
              placeholder="https://drive.google.com/…"
              aria-label="Link"
            />
            <SubmitButton className="button-secondary">Save link</SubmitButton>
          </form>
        )}
      </section>

      <section>
        <h3>Attachments</h3>
        {task.attachments.length ? (
          <ul>
            {task.attachments.map((file) => (
              <li key={file.id}>
                <a href={file.url} target="_blank" rel="noreferrer">{file.filename}</a>
                <span className="muted small"> · {formatFileSize(file.size)}</span>{" "}
                {mayEditContent && <DeleteAttachmentButton taskId={task.id} attachmentId={file.id} filename={file.filename} />}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted small">No files yet.</p>
        )}
        {mayEditContent && (
          <>
            <AttachmentUpload taskId={task.id} />
            <p className="muted small">Up to 5 MB per file. For larger files, use a Google Drive link in the Link field.</p>
          </>
        )}
      </section>

      {pastLaunches.length > 0 && (
        <section className="past-notes">
          <h3>Notes from other launches</h3>
          <p className="muted small">What people wrote on this same step in other projects.</p>
          <ul>
            {pastLaunches.map(({ task: other, notes }) => {
              const otherProject = data.projects.find((p) => p.id === other.projectId);
              return (
                <li key={other.id}>
                  <p className="past-notes-project">
                    <Link href={`/tasks/${other.id}`}>{projectLabel(other)}</Link>
                    <span className="muted small">
                      {otherProject?.startDate ? ` · Day 1 ${formatDate(otherProject.startDate)}` : ""}
                      {other.completedDate ? ` · done ${formatDate(other.completedDate)}` : ""}
                    </span>
                  </p>
                  {notes.slice(0, 3).map((note, i) => (
                    <blockquote key={i} className="prewrap">
                      {note.text}
                      {(note.author || note.date) && <footer className="muted small">{[note.author, note.date ? formatDate(note.date) : ""].filter(Boolean).join(", ")}</footer>}
                    </blockquote>
                  ))}
                  {notes.length > 3 && <p className="small"><Link href={`/tasks/${other.id}`}>{plural(notes.length - 3, "more note")}</Link></p>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section>
        <h3>Notes and history</h3>
        {isDone && (
          <p>
            Completed on {formatDate(task.completedDate)}
            {task.completedByName && ` by ${task.completedByName}`}.
          </p>
        )}
        {task.notes ? (
          <div className="notes prewrap">{task.notes}</div>
        ) : (
          <p className="muted small">No notes yet.</p>
        )}
        {mayNote && (
          <form action={addNote} className="note-form">
            <input type="hidden" name="taskId" value={task.id} />
            <textarea name="note" rows={3} maxLength={2000} placeholder="Add a note…" required />
            <SubmitButton className="button-secondary">Add note</SubmitButton>
          </form>
        )}
      </section>

      {mayManage && managementOpen() && <DeleteTaskForm taskId={task.id} taskName={task.name} />}

      {/* For Admins matching a task to its Airtable Step: Admins only, folded by default. */}
      {mayManage && task.stepReference && (
        <details className="muted small step-reference">
          <summary>Step reference</summary>
          <p>{task.stepReference}</p>
        </details>
      )}
    </main>
  );
}
