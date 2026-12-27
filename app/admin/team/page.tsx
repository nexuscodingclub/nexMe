import { AppError } from "@/lib/errors/app-error";
import { requireMember } from "@/server/auth/session";
import { listMembers } from "@/server/services/member-service";
import { TeamManager } from "@/features/admin/TeamManager";

export const instant = false;

export default async function AdminTeamPage() {
  let member;
  try {
    member = await requireMember("OWNER");
  } catch (error) {
    if (error instanceof AppError && error.code === "FORBIDDEN") {
      return (
        <div className="rounded-[var(--radius-panel)] border border-border bg-surface p-6">
          <h1 className="text-[25px] font-semibold text-ink">Owner only</h1>
          <p className="mt-2 text-sm text-muted">
            Only an organisation owner can add or remove team members.
          </p>
        </div>
      );
    }
    throw error;
  }

  const members = await listMembers(member.orgId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[31px] font-semibold leading-tight text-ink">
          Team
        </h1>
        <p className="mt-2 text-base text-muted">
          Manage who can sign in to the organiser area.
        </p>
      </div>

      <TeamManager
        initialMembers={members.map((item) => ({
          id: item.id,
          email: item.email,
          role: item.role,
          userId: item.userId,
          createdAt: item.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
