"use client";

import { useRouter } from "next/navigation";
import type { RoleOption } from "@/lib/view-as-roles";

// TEMPORARY until Google sign-in: lets the demo switch between the 7 roles.
// Each role stands for one real user who holds it (lib/view-as-roles.ts), so
// permissions follow that user's user type, as they will after sign-in.
// Only role names, user names and user types reach the browser. The Airtable token never does.

export default function ViewAsSelect({
  options,
  currentId,
}: {
  options: RoleOption[];
  currentId: string;
}) {
  const router = useRouter();
  const current = options.find((o) => o.userId && o.userId === currentId);

  function change(id: string) {
    document.cookie = `nmu_view_as=${encodeURIComponent(id)}; path=/; max-age=2592000; samesite=lax`;
    router.push("/my-work");
    router.refresh();
  }

  return (
    <label className="view-as">
      Viewing as{" "}
      <select
        value={current ? current.userId : ""}
        onChange={(e) => change(e.target.value)}
        title={current ? `Shown as ${current.userName}` : undefined}
      >
        <option value="">Choose a job title…</option>
        {options.map((o) => (
          <option key={o.roleId} value={o.userId} disabled={!o.userId}>
            {o.roleName} ({o.userId ? o.userType || "no access set" : "no active user"})
          </option>
        ))}
      </select>
    </label>
  );
}
