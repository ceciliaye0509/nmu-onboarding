import ReloadButton from "./reload-button";

// Shown when a page cannot read Airtable. People see one plain sentence; the
// technical message goes only to the server log (Netlify function logs, or the
// terminal running `npm run dev`), because it means nothing to NMU staff and can
// show internal details.
export default function LoadError({ error }: { error: unknown }) {
  console.error("Could not load data from Airtable:", error);
  return (
    <main className="page-state">
      <h2>Could not load this page</h2>
      <p role="alert">We couldn&apos;t load the latest data from Airtable. Please try again in a minute.</p>
      <p className="page-state-actions">
        <ReloadButton />
      </p>
    </main>
  );
}
