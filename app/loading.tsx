// Shown while a page reads Airtable (Next.js shows it automatically on every page).
// Grey placeholder rows in the shape of a task list, so the page does not look empty
// or broken while it loads. The rows pulse gently; people who ask their computer
// for less motion see them still (globals.css).
export default function Loading() {
  return (
    <main aria-busy="true">
      <p className="visually-hidden" role="status">Loading…</p>
      <div className="skeleton skeleton-title" aria-hidden="true" />
      <div className="skeleton skeleton-line" aria-hidden="true" />
      <div className="skeleton-table" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="skeleton-row">
            <span className="skeleton skeleton-cell-wide" />
            <span className="skeleton skeleton-cell" />
            <span className="skeleton skeleton-cell" />
          </div>
        ))}
      </div>
    </main>
  );
}
