import Link from "next/link";
import { requireMember } from "@/server/auth/session";

export const instant = false;

export default async function AdminHomePage() {
  const member = await requireMember();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[31px] font-semibold leading-tight text-ink">
          Organiser area
        </h1>
        <p className="mt-2 text-base text-muted">
          Signed in as {member.role === "OWNER" ? "Owner" : "Admin"}. Create
          sessions, assign templates, and generate access codes.
        </p>
      </div>

      <section className="rounded-[var(--radius-panel)] border border-border bg-surface p-6">
        <h2 className="text-[20px] font-semibold text-ink">Sessions</h2>
        <p className="mt-1 text-sm text-muted">
          Manage events, attending cards, completion certificates, and codes.
        </p>
        <Link
          href="/admin/sessions"
          className="mt-4 inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] bg-primary px-5 py-2 text-sm font-medium text-on-primary hover:opacity-90"
        >
          Manage sessions
        </Link>
      </section>

      {member.role === "OWNER" && (
        <section className="rounded-[var(--radius-panel)] border border-border bg-surface p-6">
          <h2 className="text-[20px] font-semibold text-ink">Team access</h2>
          <p className="mt-1 text-sm text-muted">
            Add or remove admins who can manage sessions and codes.
          </p>
          <Link
            href="/admin/team"
            className="mt-4 inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] bg-primary px-5 py-2 text-sm font-medium text-on-primary hover:opacity-90"
          >
            Manage team
          </Link>
        </section>
      )}
    </div>
  );
}
