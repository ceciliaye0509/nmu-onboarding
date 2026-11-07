"use client";
import { useActionState } from "react";
import type { SiteLite } from "@/lib/site-location";
import LocationFields from "../../_components/location-fields";
import { updateProjectLocation } from "./actions";

export default function EditLocationForm({ projectId, program, state, city, sites }: { projectId: string; program: string; state: string; city: string; sites: SiteLite[] }) {
  const [result, action, pending] = useActionState(updateProjectLocation, {});
  return <details className="overdue-details">
    <summary>Edit location</summary>
    <form action={action}>
      <p className="small muted">Pick a suggestion to reuse an existing site, or type a new one. Tasks and due dates do not change.</p>
      {result.error && <p className="error" role="alert">{result.error}</p>}
      <input type="hidden" name="projectId" value={projectId} />
      <LocationFields sites={sites} defaults={{ city, state, venue: program }} askConfirm={Boolean(result.error?.startsWith("Did you mean"))} />
      <button className="button-primary" type="submit" disabled={pending}>{pending ? "Saving…" : "Save location"}</button>
    </form>
  </details>;
}
