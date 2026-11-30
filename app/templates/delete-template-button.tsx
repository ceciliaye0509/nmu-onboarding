"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { plural } from "@/lib/plural";
import { deleteTemplate } from "./actions";

export default function DeleteTemplateButton({ id, name, steps }: { id: string; name: string; steps: number }) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  if (!asking) return <button type="button" className="button-danger button-small" onClick={() => setAsking(true)}>Delete</button>;
  return <span>
    <span className="small">Delete “{name}” and its {plural(steps, "step")}? This cannot be undone from this app. </span>
    <button type="button" className="button-danger button-small" disabled={pending} onClick={() => start(async () => {
      const result = await deleteTemplate(id);
      if (result.error) { setError(result.error); return; }
      router.refresh();
    })}>{pending ? "Deleting…" : "Yes, delete"}</button>{" "}
    <button type="button" className="button-secondary button-small" disabled={pending} onClick={() => { setAsking(false); setError(""); }}>Cancel</button>
    {error && <span className="error" role="alert"> {error}</span>}
  </span>;
}
