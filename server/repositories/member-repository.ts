import type { OrgRole } from "@/generated/prisma/client";
import { getDb } from "./db";

export type MemberRecord = {
  id: string;
  orgId: string;
  email: string;
  userId: string | null;
  role: OrgRole;
  createdAt: Date;
};

export async function findMemberByUserId(
  userId: string,
): Promise<MemberRecord | null> {
  const db = getDb();
  return db.orgMember.findFirst({
    where: { userId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      orgId: true,
      email: true,
      userId: true,
      role: true,
      createdAt: true,
    },
  });
}

export async function bindMemberByVerifiedEmail(
  email: string,
  userId: string,
): Promise<MemberRecord | null> {
  const db = getDb();
  const normalized = email.trim().toLowerCase();

  const unbound = await db.orgMember.findFirst({
    where: {
      email: normalized,
      userId: null,
    },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });

  if (!unbound) {
    return null;
  }

  return db.orgMember.update({
    where: { id: unbound.id },
    data: { userId },
    select: {
      id: true,
      orgId: true,
      email: true,
      userId: true,
      role: true,
      createdAt: true,
    },
  });
}

export async function listOrgMembers(orgId: string): Promise<MemberRecord[]> {
  const db = getDb();
  return db.orgMember.findMany({
    where: { orgId },
    orderBy: [{ role: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      orgId: true,
      email: true,
      userId: true,
      role: true,
      createdAt: true,
    },
  });
}

export async function findOrgMemberById(
  orgId: string,
  id: string,
): Promise<MemberRecord | null> {
  const db = getDb();
  return db.orgMember.findFirst({
    where: { id, orgId },
    select: {
      id: true,
      orgId: true,
      email: true,
      userId: true,
      role: true,
      createdAt: true,
    },
  });
}

export async function findOrgMemberByEmail(
  orgId: string,
  email: string,
): Promise<MemberRecord | null> {
  const db = getDb();
  return db.orgMember.findUnique({
    where: {
      orgId_email: {
        orgId,
        email: email.trim().toLowerCase(),
      },
    },
    select: {
      id: true,
      orgId: true,
      email: true,
      userId: true,
      role: true,
      createdAt: true,
    },
  });
}

export async function countOrgOwners(orgId: string): Promise<number> {
  const db = getDb();
  return db.orgMember.count({
    where: { orgId, role: "OWNER" },
  });
}

export async function createOrgMember(input: {
  orgId: string;
  email: string;
  role: OrgRole;
  actorId: string;
}): Promise<MemberRecord> {
  const db = getDb();
  const normalized = input.email.trim().toLowerCase();

  return db.$transaction(async (tx) => {
    const member = await tx.orgMember.create({
      data: {
        orgId: input.orgId,
        email: normalized,
        role: input.role,
      },
      select: {
        id: true,
        orgId: true,
        email: true,
        userId: true,
        role: true,
        createdAt: true,
      },
    });

    await tx.auditLog.create({
      data: {
        orgId: input.orgId,
        actorId: input.actorId,
        action: "member.added",
        targetType: "org_member",
        targetId: member.id,
      },
    });

    return member;
  });
}

export async function deleteOrgMember(input: {
  orgId: string;
  id: string;
  actorId: string;
}): Promise<void> {
  const db = getDb();

  await db.$transaction(async (tx) => {
    await tx.orgMember.delete({
      where: {
        id: input.id,
        orgId: input.orgId,
      },
    });

    await tx.auditLog.create({
      data: {
        orgId: input.orgId,
        actorId: input.actorId,
        action: "member.removed",
        targetType: "org_member",
        targetId: input.id,
      },
    });
  });
}
