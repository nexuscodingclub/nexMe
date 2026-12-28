import type { CardType, Prisma } from "@/generated/prisma/client";
import { getDb } from "./db";

export async function listTemplatesForOrg(orgId: string) {
  const db = getDb();
  return db.template.findMany({
    where: {
      OR: [{ orgId: null }, { orgId }],
    },
    orderBy: [{ archivedAt: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      orgId: true,
      name: true,
      type: true,
      archivedAt: true,
      createdAt: true,
      versions: {
        orderBy: { version: "desc" },
        take: 1,
        select: {
          id: true,
          version: true,
          width: true,
          height: true,
          backgroundPath: true,
        },
      },
    },
  });
}

export async function findTemplateForOrg(orgId: string, templateId: string) {
  const db = getDb();
  return db.template.findFirst({
    where: {
      id: templateId,
      OR: [{ orgId: null }, { orgId }],
    },
    select: {
      id: true,
      orgId: true,
      name: true,
      type: true,
      archivedAt: true,
      versions: {
        orderBy: { version: "desc" },
        select: {
          id: true,
          version: true,
          layout: true,
          width: true,
          height: true,
          backgroundPath: true,
          createdAt: true,
        },
      },
    },
  });
}

export async function createOrgTemplateWithVersion(input: {
  orgId: string;
  actorId: string;
  name: string;
  type: CardType;
  width: number;
  height: number;
  backgroundPath: string | null;
  layout: Prisma.InputJsonValue;
}) {
  const db = getDb();
  return db.$transaction(async (tx) => {
    const template = await tx.template.create({
      data: {
        orgId: input.orgId,
        name: input.name,
        type: input.type,
      },
      select: {
        id: true,
        name: true,
        type: true,
      },
    });

    const version = await tx.templateVersion.create({
      data: {
        templateId: template.id,
        version: 1,
        layout: input.layout,
        width: input.width,
        height: input.height,
        backgroundPath: input.backgroundPath,
      },
      select: {
        id: true,
        version: true,
      },
    });

    await tx.auditLog.create({
      data: {
        orgId: input.orgId,
        actorId: input.actorId,
        action: "template.created",
        targetType: "template",
        targetId: template.id,
      },
    });

    return { template, version };
  });
}

export async function createTemplateVersionRecord(input: {
  orgId: string;
  actorId: string;
  templateId: string;
  width: number;
  height: number;
  backgroundPath: string | null;
  layout: Prisma.InputJsonValue;
}) {
  const db = getDb();
  return db.$transaction(async (tx) => {
    const latest = await tx.templateVersion.findFirst({
      where: { templateId: input.templateId },
      orderBy: { version: "desc" },
      select: { version: true },
    });
    const nextVersion = (latest?.version ?? 0) + 1;

    const created = await tx.templateVersion.create({
      data: {
        templateId: input.templateId,
        version: nextVersion,
        layout: input.layout,
        width: input.width,
        height: input.height,
        backgroundPath: input.backgroundPath,
      },
      select: {
        id: true,
        version: true,
        width: true,
        height: true,
        backgroundPath: true,
        createdAt: true,
      },
    });

    await tx.auditLog.create({
      data: {
        orgId: input.orgId,
        actorId: input.actorId,
        action: "template.version_saved",
        targetType: "template_version",
        targetId: created.id,
      },
    });

    return created;
  });
}

export async function setTemplateArchivedRecord(input: {
  orgId: string;
  actorId: string;
  templateId: string;
  archived: boolean;
}) {
  const db = getDb();
  return db.$transaction(async (tx) => {
    const updated = await tx.template.update({
      where: { id: input.templateId, orgId: input.orgId },
      data: { archivedAt: input.archived ? new Date() : null },
      select: {
        id: true,
        archivedAt: true,
      },
    });

    await tx.auditLog.create({
      data: {
        orgId: input.orgId,
        actorId: input.actorId,
        action: input.archived ? "template.archived" : "template.restored",
        targetType: "template",
        targetId: input.templateId,
      },
    });

    return updated;
  });
}
