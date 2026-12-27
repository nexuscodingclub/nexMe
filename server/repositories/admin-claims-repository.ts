import { getDb } from "./db";

const PAGE_SIZE = 25;

export async function listSessionClaimsForOrg(input: {
  orgId: string;
  sessionId: string;
  query?: string;
  page?: number;
}) {
  const db = getDb();
  const page = Math.max(1, input.page ?? 1);
  const q = input.query?.trim();

  const where = {
    sessionCard: {
      sessionId: input.sessionId,
      session: { orgId: input.orgId },
    },
    ...(q
      ? {
          OR: [
            { fullName: { contains: q, mode: "insensitive" as const } },
            { verifyId: { contains: q, mode: "insensitive" as const } },
            { branch: { contains: q, mode: "insensitive" as const } },
            { college: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [claims, total] = await Promise.all([
    db.claim.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        fullName: true,
        branch: true,
        college: true,
        year: true,
        linkedinUrl: true,
        verifyId: true,
        createdAt: true,
        revokedAt: true,
        sessionCard: {
          select: { type: true },
        },
      },
    }),
    db.claim.count({ where }),
  ]);

  return {
    claims,
    total,
    page,
    pageSize: PAGE_SIZE,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function listAllSessionClaimsForCsv(input: {
  orgId: string;
  sessionId: string;
}) {
  const db = getDb();
  return db.claim.findMany({
    where: {
      sessionCard: {
        sessionId: input.sessionId,
        session: { orgId: input.orgId },
      },
    },
    orderBy: { createdAt: "asc" },
    select: {
      fullName: true,
      branch: true,
      college: true,
      year: true,
      linkedinUrl: true,
      verifyId: true,
      createdAt: true,
      revokedAt: true,
      sessionCard: {
        select: { type: true },
      },
    },
  });
}

export async function findClaimForOrg(orgId: string, claimId: string) {
  const db = getDb();
  return db.claim.findFirst({
    where: {
      id: claimId,
      sessionCard: {
        session: { orgId },
      },
    },
    select: {
      id: true,
      revokedAt: true,
    },
  });
}

export async function setClaimRevokedForOrg(input: {
  orgId: string;
  actorId: string;
  claimId: string;
  revoked: boolean;
}) {
  const db = getDb();
  return db.$transaction(async (tx) => {
    const updated = await tx.claim.update({
      where: { id: input.claimId },
      data: { revokedAt: input.revoked ? new Date() : null },
      select: {
        id: true,
        revokedAt: true,
      },
    });

    await tx.auditLog.create({
      data: {
        orgId: input.orgId,
        actorId: input.actorId,
        action: input.revoked ? "claim.revoked" : "claim.restored",
        targetType: "claim",
        targetId: input.claimId,
      },
    });

    return updated;
  });
}

/** Deletes the user's profile and cascades to all their claims. */
export async function deleteUserProfileAndClaims(userId: string) {
  const db = getDb();
  await db.$transaction(async (tx) => {
    await tx.claim.deleteMany({ where: { userId } });
    await tx.profile.deleteMany({ where: { id: userId } });
  });
}
