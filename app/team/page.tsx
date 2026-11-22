import { redirect } from "next/navigation";
import { getViewer, leaderManagesTask } from "@/lib/access";
import { loadAppData } from "@/lib/airtable/load-app-data";
import { teamRevision } from "@/lib/team-management";
import FilteredTasks from "../_components/filtered-tasks";
import LoadError from "../_components/load-error";
import TeamForm from "./team-form";
import { managementOpen } from "@/lib/management";
import Toast from "@/app/_components/toast";

export const dynamic = "force-dynamic";
export const metadata = { title: "My team" };
export default async function TeamPage({ searchParams }: { searchParams: Promise<{ leaderId?: string; saved?: string }> }) {
  const params = await searchParams;
  let data;
  try { data = await loadAppData(); } catch (error) { return <LoadError error={error} />; }
  const viewer = await getViewer(data.users);
  // Admins edit Reports to on the Users page now (Nov 22, Cecilia Ye).
  if (viewer?.userType === "Admin") redirect("/users");
  if (!viewer || viewer.userType !== "Leadership") return <main><h2>My team</h2><p>Only Leadership users have a team page. Admins set who reports to whom in Admin → Users.</p></main>;
  const leader = viewer;
  const staff = data.users.filter(u => u.userType === "Staff");
  const blocked = !managementOpen();
  return <main>
    <h2>My team</h2>
    {blocked && <p className="notice">Team changes are available in local development until secure sign-in is added.</p>}
    {params.saved === "1" && <Toast>Team saved. Task assignments were kept.</Toast>}
    <>
      <p>Team for {leader.name}</p>
      <TeamForm key={`${leader.id}:${teamRevision(staff, leader.id)}`} leaderId={leader.id} revision={teamRevision(staff, leader.id)} staff={staff.map(s => ({ id: s.id, name: s.name, active: s.active, selected: s.managedByIds.includes(leader.id) }))} blocked={blocked} />
      <h3>Team tasks</h3>
      <p className="muted small">A shared task remains manageable while at least one active assignee is on this team. Inactive staff retain their assignments for Admin handoff.</p>
      <FilteredTasks key={leader.id} tasks={data.tasks.filter(t => t.projectActive && leaderManagesTask(leader, t, data.users))} today={data.today} scope="tasks assigned to this team's active staff" />
    </>
  </main>;
}
