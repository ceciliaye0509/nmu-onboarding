import ProjectForm from "./project-form";

export const dynamic = "force-dynamic";

export default function NewProjectPage() {
  if (process.env.NODE_ENV !== "development") {
    return (
      <main>
        <h2>Project creation is not enabled here yet</h2>
        <p className="muted">
          Task generation is limited to local development until Stage 4 adds
          sign-in and server-side Admin authorization.
        </p>
        <a href="/">Back to Stage 1</a>
      </main>
    );
  }

  return <ProjectForm />;
}
