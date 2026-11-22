import Link from "next/link";
import { getViewer } from "@/lib/access";
import { loadAppData } from "@/lib/airtable/load-app-data";
import { loadTemplates } from "@/lib/templates/data";
import { copyTemplateSteps } from "@/lib/templates/rules";
import LoadError from "../_components/load-error";
import TemplateEditor from "./editor";
import DeleteTemplateButton from "./delete-template-button";
import { managementOpen } from "@/lib/management";
import Toast from "@/app/_components/toast";
export const dynamic = "force-dynamic";
export const metadata = { title: "Task templates" };
export default async function TemplatesPage({ searchParams }: { searchParams: Promise<{ id?: string; saved?: string; copy?: string }> }) {
  const params = await searchParams;
  let data;
  try {
    const app = await loadAppData();
    const viewer = await getViewer(app.users);
    if (viewer?.userType !== "Admin") return <main><h2>Task templates</h2><p>Only active Admins can manage templates.</p></main>;
    data = await loadTemplates();
  } catch (error) { return <LoadError error={error} />; }
  const selected = data.templates.find(t => t.id === params.id);
  const source = data.templates.find(t => t.id === params.copy);
  const initial = source ? { name: `Copy of ${source.name}`, steps: copyTemplateSteps(source.steps) } : undefined;
  const blocked = !managementOpen();
  return <main>
    <h2>Task templates</h2>
    <p>Each template is the list of tasks for one site type (for example YMCA or NonYMCA). Choose <strong>Edit template</strong> to add, change, remove or reorder its steps: drag a step, or use Up and Down.</p>
    {blocked && <p className="notice">Template saving is available in local development until secure sign-in is added.</p>}
    {params.saved === "1" && <Toast>Template saved. Existing project tasks were kept.</Toast>}
    <div className="template-table-wrap"><table><thead><tr><th>Name</th><th>Status</th><th>Steps</th><th>Action</th></tr></thead><tbody>
      {data.templates.map(t => <tr key={t.id}><td>{t.name}</td><td>{t.status}</td><td>{t.steps.length}</td><td><Link href={`/templates?id=${t.id}`}>Edit template</Link>{!blocked && !["nonymca", "ymca"].includes(t.name.trim().toLowerCase()) && <> · <DeleteTemplateButton id={t.id} name={t.name} steps={t.steps.length} /></>}</td></tr>)}
    </tbody></table></div>
    <p>Create a new template: <Link href="/templates">start blank</Link>{data.templates.map(t => <span key={t.id}> · <Link href={`/templates?copy=${t.id}`}>copy of {t.name}</Link></span>)}</p>
    {params.id && !selected ? <p className="error">Template not found. Select one from the list.</p> : <TemplateEditor key={`${selected?.id || (source ? `copy:${source.id}` : "new")}:${selected?.revision || ""}`} template={selected} initial={initial} roles={data.roles} categories={data.templates.flatMap(t => t.steps.map(s => s.category))} blocked={blocked} />}
  </main>;
}
