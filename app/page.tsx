import { loadStage1 } from "@/lib/airtable/load-stage1";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  try {
    const data = await loadStage1();
    const preview = data.work.slice(0, 25);

    return (
      <main>
        {process.env.NODE_ENV === "development" && (
          <p className="stage-link">
            <a href="/projects/new">Stage 2: create a project and generate tasks</a>
          </p>
        )}
        <p className="muted">
          Read-only check against the development base. This page does not
          create or change records.
        </p>
        <div className="summary">
          <div>
            <strong>{data.templates.length}</strong>
            <span>Templates</span>
          </div>
          <div>
            <strong>{data.stepCount}</strong>
            <span>Steps</span>
          </div>
          <div>
            <strong>{data.sessions.length}</strong>
            <span>Sessions</span>
          </div>
          <div>
            <strong>{data.work.length}</strong>
            <span>Work records</span>
          </div>
          <div>
            <strong>{data.users.length}</strong>
            <span>Users</span>
          </div>
        </div>

        <h2>Templates</h2>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Status</th>
              <th>Steps</th>
            </tr>
          </thead>
          <tbody>
            {data.templates.map((row) => (
              <tr key={row.id}>
                <td>{row.name || "—"}</td>
                <td>{row.status || "—"}</td>
                <td>{row.stepCount}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2>Sessions</h2>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Start date</th>
              <th>Status</th>
              <th>Work</th>
            </tr>
          </thead>
          <tbody>
            {data.sessions.map((row) => (
              <tr key={row.id}>
                <td>{row.name || "—"}</td>
                <td>{row.startDate || "—"}</td>
                <td>{row.status || "—"}</td>
                <td>{row.workCount}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2>Users</h2>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Rights</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {data.users.map((row) => (
              <tr key={row.id}>
                <td>{row.name || "—"}</td>
                <td>{row.email || "—"}</td>
                <td>{row.rights || "—"}</td>
                <td>{row.status || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2>
          Work preview ({preview.length} of {data.work.length})
        </h2>
        <table>
          <thead>
            <tr>
              <th>Unique</th>
              <th>Status</th>
              <th>Due date</th>
              <th>Owner</th>
            </tr>
          </thead>
          <tbody>
            {preview.map((row) => (
              <tr key={row.id}>
                <td>{row.unique || "—"}</td>
                <td>{row.status || "—"}</td>
                <td>{row.dueDate || "—"}</td>
                <td>{row.owner || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </main>
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return (
      <main>
        <div className="error">{message}</div>
      </main>
    );
  }
}
