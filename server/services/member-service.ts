import { AppError } from "@/lib/errors/app-error";
import {
  bindMemberByVerifiedEmail,
  countOrgOwners,
  createOrgMember,
  deleteOrgMember,
  findMemberByUserId,
  findOrgMemberByEmail,
  findOrgMemberById,
  listOrgMembers,
  type MemberRecord,
} from "@/server/repositories/member-repository";

export type MemberRole = "OWNER" | "ADMIN";

export async function resolveMemberForUser(input: {
  userId: string;
  email: string | null;
  emailVerified: boolean;
}): Promise<MemberRecord | null> {
  // Always check bound user_id first so removals take effect immediately.
  const bound = await findMemberByUserId(input.userId);
  if (bound) {
    return bound;
  }

  // Only match by email when the email is verified and the invite row is unbound.
  if (input.email && input.emailVerified) {
    return bindMemberByVerifiedEmail(input.email, input.userId);
  }

  return null;
}

export async function listMembers(orgId: string) {
  return listOrgMembers(orgId);
}

export async function addMember(input: {
  orgId: string;
  actorId: string;
  email: string;
  role: MemberRole;
}) {
  const existing = await findOrgMemberByEmail(input.orgId, input.email);
  if (existing) {
    throw new AppError(
      "VALIDATION_FAILED",
      "That email is already listed as a team member.",
      { fields: { email: ["Already a member of this organisation."] } },
    );
  }

  return createOrgMember({
    orgId: input.orgId,
    actorId: input.actorId,
    email: input.email,
    role: input.role,
  });
}

export async function removeMember(input: {
  orgId: string;
  actorId: string;
  id: string;
}) {
  const target = await findOrgMemberById(input.orgId, input.id);
  if (!target) {
    throw new AppError("NOT_FOUND", "Team member not found.");
  }

  if (target.role === "OWNER") {
    const ownerCount = await countOrgOwners(input.orgId);
    if (ownerCount <= 1) {
      throw new AppError(
        "FORBIDDEN",
        "The last owner cannot be removed. Add another owner first.",
      );
    }
  }

  await deleteOrgMember({
    orgId: input.orgId,
    id: input.id,
    actorId: input.actorId,
  });
}
