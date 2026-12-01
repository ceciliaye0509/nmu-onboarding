// Who a task is assigned to (Nov 30 / Dec 1, Cecilia Ye): job titles, and under each job
// title the people who hold it. Used on the task page (Change…) and when adding tasks on a
// project page, so all three ask the same way. Sends `roleIds` (Work → Assigned Roles) and
// `ownerIds` (Work → Owner); the server checks them again.

export type PickerUser = { id: string; name: string; roleIds: string[] };
export type PickerRole = { id: string; name: string };

export default function AssignOptions({ users, roles, ownerIds = [], roleIds = [] }: {
  users: PickerUser[];
  roles: PickerRole[];
  ownerIds?: string[]; // ticked at the start
  roleIds?: string[];
}) {
  // Job titles someone active holds, plus any already ticked.
  const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);
  const shownRoles = roles.filter(r => roleIds.includes(r.id) || users.some(u => u.roleIds.includes(r.id))).sort(byName);
  const peopleIn = (roleId: string) => users.filter(u => u.roleIds.includes(roleId)).sort(byName);
  const noTitle = users.filter(u => !u.roleIds.some(id => shownRoles.some(r => r.id === id))).sort(byName);
  return <>
    <fieldset>
      <legend>Job titles <span className="muted small">(everyone with the job title)</span></legend>
      <div className="assign-options">
        {shownRoles.map(r => <label key={r.id}><input type="checkbox" name="roleIds" value={r.id} defaultChecked={roleIds.includes(r.id)} />{r.name} <span className="muted small">· {peopleIn(r.id).length === 1 ? "1 person" : `${peopleIn(r.id).length} people`}</span></label>)}
      </div>
    </fieldset>
    <fieldset>
      <legend>People <span className="muted small">(only these people)</span></legend>
      {[...shownRoles.map(r => ({ title: r.name, people: peopleIn(r.id) })), { title: "No job title", people: noTitle }].filter(g => g.people.length).map(g => <div key={g.title} className="assign-group">
        <span className="assign-group-title">{g.title}</span>
        <div className="assign-options">
          {g.people.map(u => <label key={`${g.title}:${u.id}`}><input type="checkbox" name="ownerIds" value={u.id} defaultChecked={ownerIds.includes(u.id)} />{u.name}</label>)}
        </div>
      </div>)}
    </fieldset>
  </>;
}
