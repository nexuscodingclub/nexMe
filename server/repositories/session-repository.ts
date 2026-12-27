import type { CardType, SessionStatus } from "@/generated/prisma/client";
import { getDb } from "./db";

export async function getOrganizationTimezone(orgId: string): Promise<string> {
  const db = getDb();
  const org = await db.organization.findUnique({
    where: { id: orgId },
    select: { timezone: true },
  });
  return org?.timezone ?? "Asia/Kolkata";
}

export async function listSessionsByOrg(orgId: string) {
  const db = getDb();
  return db.session.findMany({
    where: { orgId },
    orderBy: [{ startsAt: "desc" }],
    select: {
      id: true,
      title: true,
      speaker: true,
      venue: true,
      startsAt: true,
      endsAt: true,
      status: true,
      createdAt: true,
      cards: {
        select: {
          id: true,
          type: true,
          accessCodes: {
            select: {
              id: true,
              code: true,
              claimCount: true,
              maxClaims: true,
              disabledAt: true,
              opensAt: true,
              closesAt: true,
            },
          },
        },
      },
    },
  });
}

export async function findSessionById(orgId: string, sessionId: string) {
  const db = getDb();
  return db.session.findFirst({
    where: { id: sessionId, orgId },
    select: {
      id: true,
      orgId: true,
      title: true,
      speaker: true,
      venue: true,
      startsAt: true,
      endsAt: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      cards: {
        orderBy: { type: "asc" },
        select: {
          id: true,
          type: true,
          templateVersionId: true,
          templateVersion: {
            select: {
              id: true,
              version: true,
              width: true,
              height: true,
              template: {
                select: {
                  id: true,
                  name: true,
                  type: true,
                },
              },
            },
          },
          accessCodes: {
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              code: true,
              opensAt: true,
              closesAt: true,
              maxClaims: true,
              claimCount: true,
              disabledAt: true,
              createdAt: true,
            },
          },
        },
      },
    },
  });
}

export async function createSessionRecord(input: {
  orgId: string;
  title: string;
  speaker: string;
  venue: string;
  startsAt: Date;
  endsAt: Date;
}) {
  const db = getDb();
  return db.session.create({
    data: {
      orgId: input.orgId,
      title: input.title,
      speaker: input.speaker,
      venue: input.venue,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      status: "DRAFT",
    },
    select: {
      id: true,
      title: true,
      speaker: true,
      venue: true,
      startsAt: true,
      endsAt: true,
      status: true,
    },
  });
}

export async function updateSessionRecord(input: {
  orgId: string;
  sessionId: string;
  actorId: string;
  data: {
    title?: string;
    speaker?: string;
    venue?: string;
    startsAt?: Date;
    endsAt?: Date;
    status?: SessionStatus;
  };
  auditAction?: string;
}) {
  const db = getDb();
  return db.$transaction(async (tx) => {
    const updated = await tx.session.update({
      where: {
        id: input.sessionId,
        orgId: input.orgId,
      },
      data: input.data,
      select: {
        id: true,
        title: true,
        speaker: true,
        venue: true,
        startsAt: true,
        endsAt: true,
        status: true,
      },
    });

    if (input.auditAction) {
      await tx.auditLog.create({
        data: {
          orgId: input.orgId,
          actorId: input.actorId,
          action: input.auditAction,
          targetType: "session",
          targetId: input.sessionId,
        },
      });
    }

    return updated;
  });
}

export async function listAvailableTemplates(orgId: string) {
  const db = getDb();
  return db.template.findMany({
    where: {
      archivedAt: null,
      OR: [{ orgId: null }, { orgId }],
    },
    orderBy: [{ type: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      type: true,
      versions: {
        orderBy: { version: "desc" },
        take: 1,
        select: {
          id: true,
          version: true,
          width: true,
          height: true,
        },
      },
    },
  });
}

export async function findUsableTemplateVersion(
  orgId: string,
  templateVersionId: string,
  cardType: CardType,
) {
  const db = getDb();
  return db.templateVersion.findFirst({
    where: {
      id: templateVersionId,
      template: {
        type: cardType,
        archivedAt: null,
        OR: [{ orgId: null }, { orgId }],
      },
    },
    select: { id: true },
  });
}

export async function upsertSessionCardRecord(input: {
  sessionId: string;
  type: CardType;
  templateVersionId: string;
}) {
  const db = getDb();
  return db.sessionCard.upsert({
    where: {
      sessionId_type: {
        sessionId: input.sessionId,
        type: input.type,
      },
    },
    create: {
      sessionId: input.sessionId,
      type: input.type,
      templateVersionId: input.templateVersionId,
    },
    update: {
      templateVersionId: input.templateVersionId,
    },
    select: {
      id: true,
      sessionId: true,
      type: true,
      templateVersionId: true,
    },
  });
}

export async function findSessionCardForOrg(
  orgId: string,
  sessionId: string,
  type: CardType,
) {
  const db = getDb();
  return db.sessionCard.findFirst({
    where: {
      sessionId,
      type,
      session: { orgId },
    },
    select: {
      id: true,
      sessionId: true,
      type: true,
    },
  });
}
