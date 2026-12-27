"use client";

import { useState } from "react";

export interface TeamMemberItem {
  id: string;
  email: string;
  role: "OWNER" | "ADMIN";
  userId: string | null;
  createdAt: string;
}

interface TeamManagerProps {
  initialMembers: TeamMemberItem[];
}

export function TeamManager({ initialMembers }: TeamManagerProps) {
  const [members, setMembers] = useState<TeamMemberItem[]>(initialMembers);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"ADMIN" | "OWNER">("ADMIN");
  const [submitting, setSubmitting] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleAdd(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      });
      const payload = (await response.json()) as {
        member?: TeamMemberItem;
        error?: { message?: string };
      };
      if (!response.ok || !payload.member) {
        setError(payload.error?.message ?? "Couldn't add team member.");
        return;
      }
      setMembers((prev) => [...prev, payload.member!]);
      setEmail("");
      setRole("ADMIN");
      setSuccess(`Added ${payload.member.email}.`);
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemove(member: TeamMemberItem) {
    setError(null);
    setSuccess(null);
    setRemovingId(member.id);

    try {
      const response = await fetch("/api/admin/members", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: member.id }),
      });
      const payload = (await response.json()) as {
        error?: { message?: string };
      };
      if (!response.ok) {
        setError(payload.error?.message ?? "Couldn't remove team member.");
        return;
      }
      setMembers((prev) => prev.filter((item) => item.id !== member.id));
      setSuccess(`Removed ${member.email}.`);
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[var(--radius-panel)] border border-border bg-surface p-6">
        <h2 className="text-[20px] font-semibold text-ink">Add team member</h2>
        <p className="mt-1 text-sm text-muted">
          Invited people become admins automatically on their first sign-in with
          a verified email.
        </p>

        <form
          onSubmit={handleAdd}
          className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label
              htmlFor="member-email"
              className="mb-1 block text-sm font-medium text-ink"
            >
              Email
            </label>
            <input
              id="member-email"
              type="email"
              required
              placeholder="name@college.edu"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
            />
          </div>

          <div className="sm:w-36">
            <label
              htmlFor="member-role"
              className="mb-1 block text-sm font-medium text-ink"
            >
              Role
            </label>
            <select
              id="member-role"
              value={role}
              onChange={(event) =>
                setRole(event.target.value as "ADMIN" | "OWNER")
              }
              className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-control-border bg-surface px-3 py-2 text-ink"
            >
              <option value="ADMIN">Admin</option>
              <option value="OWNER">Owner</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] rounded-[var(--radius-control)] bg-primary px-5 py-2 text-sm font-medium text-on-primary hover:opacity-90 disabled:opacity-60"
          >
            {submitting ? "Adding..." : "Add member"}
          </button>
        </form>

        <div aria-live="polite" className="mt-3 space-y-2">
          {error && <p className="text-sm text-danger">{error}</p>}
          {success && <p className="text-sm text-success">{success}</p>}
        </div>
      </section>

      <section className="rounded-[var(--radius-panel)] border border-border bg-surface p-6">
        <h2 className="text-[20px] font-semibold text-ink">Current team</h2>

        {members.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            No team members yet. Add an email above to invite an admin.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {members.map((member) => (
              <li
                key={member.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium text-ink">{member.email}</p>
                  <p className="text-sm text-muted">
                    {member.role === "OWNER" ? "Owner" : "Admin"} ·{" "}
                    {member.userId ? "Active" : "Pending first sign-in"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemove(member)}
                  disabled={removingId === member.id}
                  className="min-h-[44px] rounded-[var(--radius-control)] border border-control-border bg-surface px-4 py-2 text-sm font-medium text-danger hover:opacity-90 disabled:opacity-60"
                >
                  {removingId === member.id ? "Removing..." : "Remove"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
