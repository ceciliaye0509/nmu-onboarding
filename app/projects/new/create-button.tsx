"use client";
import { useFormStatus } from "react-dom";

// Creating a project writes every task to Airtable 10 at a time, so it takes a
// while. Say so instead of looking frozen (Nov 19, Cecilia Ye).
export default function CreateButton() {
  const { pending } = useFormStatus();
  return <>
    <button type="submit" className="button-primary" disabled={pending}>
      {pending ? "Creating the project and its tasks…" : "Create project and tasks"}
    </button>
    {pending && <p className="small muted" role="status">This can take 10–20 seconds for a full task template. Please keep this page open.</p>}
  </>;
}
