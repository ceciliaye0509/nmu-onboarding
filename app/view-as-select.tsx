"use client";

import { useRouter } from "next/navigation";

// TEMPORARY until Google sign-in: lets the demo switch between users.
// Only names and user types reach the browser. The Airtable token never does.

type Option = { id: string; name: string; userType: string };

export default function ViewAsSelect({
  users,
  currentId,
}: {
  users: Option[];
  currentId: string;
}) {
  const router = useRouter();

  function change(id: string) {
    document.cookie = `nmu_view_as=${encodeURIComponent(id)}; path=/; max-age=2592000; samesite=lax`;
    router.push("/my-work");
    router.refresh();
  }

  return (
    <label className="view-as">
      Viewing as{" "}
      <select value={currentId} onChange={(e) => change(e.target.value)}>
        <option value="">Choose a user…</option>
        {users.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name} ({u.userType || "no user type"})
          </option>
        ))}
      </select>
    </label>
  );
}
