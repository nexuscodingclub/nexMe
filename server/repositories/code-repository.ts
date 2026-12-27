import { generateAccessCode } from "@/lib/codes/access-code";
import { getDb } from "./db";

export async function createAccessCodeRecord(input: {
  orgId: string;
  actorId: string;
  sessionCardId: string;
  opensAt: Date;
  closesAt: Date;
  maxClaims: number | null;
}) {
  const db = getDb();
  const maxAttempts = 5;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const code = generateAccessCode();
    try {
      return await db.$transaction(async (tx) => {
        const created = await tx.accessCode.create({
          data: {
            sessionCardId: input.sessionCardId,
            code,
            opensAt: input.opensAt,
            closesAt: input.closesAt,
            maxClaims: input.maxClaims,
          },
          select: {
            id: true,
            sessionCardId: true,
            code: true,
            opensAt: true,
            closesAt: true,
            maxClaims: true,
            claimCount: true,
            disabledAt: true,
            createdAt: true,
          },
        });

        await tx.auditLog.create({
          data: {
            orgId: input.orgId,
            actorId: input.actorId,
            action: "code.created",
            targetType: "access_code",
            targetId: created.id,
          },
        });

        return created;
      });
    } catch (error) {
      const prismaError = error as { code?: string };
      if (prismaError.code === "P2002" && attempt < maxAttempts - 1) {
        continue;
      }
      throw error;
    }
  }

  throw new Error("Could not generate a unique access code.");
}

export async function findAccessCodeForOrg(orgId: string, codeId: string) {
  const db = getDb();
  return db.accessCode.findFirst({
    where: {
      id: codeId,
      sessionCard: {
        session: { orgId },
      },
    },
    select: {
      id: true,
      code: true,
      opensAt: true,
      closesAt: true,
      maxClaims: true,
      claimCount: true,
      disabledAt: true,
      sessionCard: {
        select: {
          id: true,
          type: true,
          session: {
            select: {
              id: true,
              title: true,
              speaker: true,
              venue: true,
              startsAt: true,
              endsAt: true,
              status: true,
              organization: {
                select: {
                  name: true,
                  timezone: true,
                },
              },
            },
          },
        },
      },
    },
  });
}

export async function updateAccessCodeRecord(input: {
  orgId: string;
  actorId: string;
  codeId: string;
  data: {
    opensAt?: Date;
    closesAt?: Date;
    maxClaims?: number | null;
    disabledAt?: Date | null;
  };
  auditAction: string;
}) {
  const db = getDb();
  return db.$transaction(async (tx) => {
    const updated = await tx.accessCode.update({
      where: { id: input.codeId },
      data: input.data,
      select: {
        id: true,
        sessionCardId: true,
        code: true,
        opensAt: true,
        closesAt: true,
        maxClaims: true,
        claimCount: true,
        disabledAt: true,
      },
    });

    await tx.auditLog.create({
      data: {
        orgId: input.orgId,
        actorId: input.actorId,
        action: input.auditAction,
        targetType: "access_code",
        targetId: input.codeId,
      },
    });

    return updated;
  });
}

export async function findAccessCodeByNormalized(normalizedCode: string) {
  const db = getDb();
  return db.accessCode.findUnique({
    where: { code: normalizedCode },
    select: {
      id: true,
      code: true,
      opensAt: true,
      closesAt: true,
      maxClaims: true,
      claimCount: true,
      disabledAt: true,
      sessionCard: {
        select: {
          id: true,
          type: true,
          session: {
            select: {
              id: true,
              title: true,
              speaker: true,
              venue: true,
              startsAt: true,
              endsAt: true,
              status: true,
              organization: {
                select: {
                  name: true,
                  timezone: true,
                },
              },
            },
          },
        },
      },
    },
  });
}
