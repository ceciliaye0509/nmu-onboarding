export default function LoadError({ error }: { error: unknown }) {
  const message = error instanceof Error ? error.message : "Unknown error";
  return (
    <main>
      <div className="error">
        Could not load data from Airtable.
        {"\n\n"}
        {message}
      </div>
    </main>
  );
}
