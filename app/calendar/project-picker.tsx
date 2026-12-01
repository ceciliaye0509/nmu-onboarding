"use client";

import { useRouter } from "next/navigation";

// Shows one project's tasks on the calendar (Nov 30, Cecilia Ye). The project is kept
// in the link like the month, so a filtered calendar can be bookmarked or shared.
export default function ProjectPicker({ projects, value, baseHref }: {
  projects: { id: string; label: string }[];
  value: string;
  baseHref: string; // the current calendar link without a project
}) {
  const router = useRouter();
  return (
    <label className="cal-project">
      <span className="visually-hidden">Project</span>
      <select value={value} onChange={(e) => router.push(e.target.value ? `${baseHref}&project=${e.target.value}` : baseHref)}>
        <option value="">All projects</option>
        {projects.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
      </select>
    </label>
  );
}
