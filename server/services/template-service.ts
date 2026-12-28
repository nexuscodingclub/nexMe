import { AppError } from "@/lib/errors/app-error";
import { inspectImageBuffer } from "@/lib/security/image-check";
import {
  type TemplateLayout,
  validateTemplateLayoutForType,
} from "@/lib/validation/template-layout";
import {
  createOrgTemplateWithVersion,
  createTemplateVersionRecord,
  findTemplateForOrg,
  listTemplatesForOrg,
  setTemplateArchivedRecord,
} from "@/server/repositories/template-repository";
import {
  createTemplateSignedUploadUrl,
  deleteTemplateObject,
  downloadTemplateObject,
} from "@/server/storage/templates-bucket";

async function verifyUploadedBackgroundPath(orgId: string, path: string) {
  if (!path.startsWith(`${orgId}/`)) {
    throw new AppError("FORBIDDEN", "Background image belongs to another org.");
  }

  const bytes = await downloadTemplateObject(path);
  try {
    return inspectImageBuffer(bytes);
  } catch (error) {
    await deleteTemplateObject(path);
    throw new AppError(
      "VALIDATION_FAILED",
      error instanceof Error ? error.message : "Invalid background image.",
    );
  }
}

function buildStarterLayout(input: {
  type: "ATTENDING" | "COMPLETION";
  width: number;
  height: number;
  backgroundPath?: string;
}): TemplateLayout {
  const background = input.backgroundPath
    ? { kind: "image" as const, path: input.backgroundPath }
    : {
        kind: "gradient" as const,
        from: input.type === "COMPLETION" ? "#FFFFFF" : "#101321",
        to: input.type === "COMPLETION" ? "#EFF1F7" : "#2F3BB8",
        angle: 145,
      };

  const textColor = input.type === "COMPLETION" ? "#161A2B" : "#FFFFFF";

  if (input.type === "COMPLETION") {
    return {
      schema: 1,
      width: input.width,
      height: input.height,
      background,
      fields: [
        {
          id: "full-name",
          kind: "text",
          source: "fullName",
          x: Math.round(input.width * 0.1),
          y: Math.round(input.height * 0.34),
          w: Math.round(input.width * 0.8),
          h: 160,
          font: "playfair",
          size: 88,
          minSize: 36,
          weight: 700,
          color: textColor,
          align: "center",
          maxLines: 2,
        },
        {
          id: "session-title",
          kind: "text",
          source: "sessionTitle",
          x: Math.round(input.width * 0.1),
          y: Math.round(input.height * 0.56),
          w: Math.round(input.width * 0.8),
          h: 120,
          font: "syne",
          size: 48,
          minSize: 24,
          weight: 700,
          color: textColor,
          align: "center",
          maxLines: 2,
        },
        {
          id: "date",
          kind: "text",
          source: "date",
          x: Math.round(input.width * 0.1),
          y: Math.round(input.height * 0.78),
          w: Math.round(input.width * 0.35),
          h: 52,
          font: "jakarta",
          size: 28,
          minSize: 18,
          weight: 600,
          color: textColor,
          align: "left",
          maxLines: 1,
        },
        {
          id: "verify-id",
          kind: "text",
          source: "verifyId",
          x: Math.round(input.width * 0.1),
          y: Math.round(input.height * 0.86),
          w: Math.round(input.width * 0.35),
          h: 44,
          font: "jakarta",
          size: 24,
          minSize: 16,
          weight: 600,
          color: textColor,
          align: "left",
          maxLines: 1,
        },
        {
          id: "qr",
          kind: "qr",
          x: Math.round(input.width * 0.78),
          y: Math.round(input.height * 0.74),
          w: 220,
          h: 220,
        },
      ],
    };
  }

  return {
    schema: 1,
    width: input.width,
    height: input.height,
    background,
    fields: [
      {
        id: "photo",
        kind: "photo",
        shape: "circle",
        x: Math.round(input.width / 2 - 160),
        y: Math.round(input.height * 0.34),
        w: 320,
        h: 320,
        ringColor: "#FFC24B",
        ringWidth: 8,
      },
      {
        id: "full-name",
        kind: "text",
        source: "fullName",
        x: Math.round(input.width * 0.08),
        y: Math.round(input.height * 0.64),
        w: Math.round(input.width * 0.84),
        h: 140,
        font: "syne",
        size: 60,
        minSize: 28,
        weight: 700,
        color: textColor,
        align: "center",
        maxLines: 2,
      },
      {
        id: "session-title",
        kind: "text",
        source: "sessionTitle",
        x: Math.round(input.width * 0.08),
        y: Math.round(input.height * 0.14),
        w: Math.round(input.width * 0.84),
        h: 180,
        font: "syne",
        size: 56,
        minSize: 28,
        weight: 700,
        color: textColor,
        align: "center",
        maxLines: 3,
      },
    ],
  };
}

export async function listTemplates(orgId: string) {
  return listTemplatesForOrg(orgId);
}

export async function getTemplateDetail(orgId: string, templateId: string) {
  const tpl = await findTemplateForOrg(orgId, templateId);
  if (!tpl) {
    throw new AppError("NOT_FOUND", "Template not found.");
  }
  return tpl;
}

export async function requestBackgroundUploadUrl(input: {
  orgId: string;
  contentType: "image/png" | "image/jpeg" | "image/webp";
}) {
  return createTemplateSignedUploadUrl(input);
}

export async function createCustomTemplate(input: {
  orgId: string;
  actorId: string;
  name: string;
  type: "ATTENDING" | "COMPLETION";
  width: number;
  height: number;
  backgroundPath?: string;
}) {
  if (input.backgroundPath) {
    await verifyUploadedBackgroundPath(input.orgId, input.backgroundPath);
  }

  const starter = buildStarterLayout({
    type: input.type,
    width: input.width,
    height: input.height,
    backgroundPath: input.backgroundPath,
  });
  const validated = validateTemplateLayoutForType(starter, input.type);

  return createOrgTemplateWithVersion({
    orgId: input.orgId,
    actorId: input.actorId,
    name: input.name,
    type: input.type,
    width: validated.width,
    height: validated.height,
    backgroundPath: input.backgroundPath ?? null,
    layout: validated,
  });
}

export async function saveTemplateNewVersion(input: {
  orgId: string;
  actorId: string;
  templateId: string;
  layout: TemplateLayout;
}) {
  const tpl = await findTemplateForOrg(input.orgId, input.templateId);
  if (!tpl) {
    throw new AppError("NOT_FOUND", "Template not found.");
  }
  if (tpl.orgId !== input.orgId) {
    throw new AppError(
      "FORBIDDEN",
      "Built-in templates cannot be edited directly. Duplicate it first.",
    );
  }

  let validated: TemplateLayout;
  try {
    validated = validateTemplateLayoutForType(input.layout, tpl.type);
  } catch (error) {
    throw new AppError(
      "VALIDATION_FAILED",
      error instanceof Error ? error.message : "Invalid template layout.",
    );
  }

  const latestVersion = tpl.versions[0];
  let backgroundPath: string | null = null;
  if (validated.background.kind === "image") {
    backgroundPath = validated.background.path;
    if (latestVersion?.backgroundPath !== backgroundPath) {
      await verifyUploadedBackgroundPath(input.orgId, backgroundPath);
    }
  }

  return createTemplateVersionRecord({
    orgId: input.orgId,
    actorId: input.actorId,
    templateId: tpl.id,
    width: validated.width,
    height: validated.height,
    backgroundPath,
    layout: validated,
  });
}

export async function duplicateTemplate(input: {
  orgId: string;
  actorId: string;
  templateId: string;
}) {
  const tpl = await findTemplateForOrg(input.orgId, input.templateId);
  if (!tpl || tpl.versions.length === 0) {
    throw new AppError("NOT_FOUND", "Template not found.");
  }

  const latest = tpl.versions[0]!;
  const validated = validateTemplateLayoutForType(latest.layout, tpl.type);

  return createOrgTemplateWithVersion({
    orgId: input.orgId,
    actorId: input.actorId,
    name: `${tpl.name} (Copy)`.slice(0, 80),
    type: tpl.type,
    width: validated.width,
    height: validated.height,
    backgroundPath: latest.backgroundPath,
    layout: validated,
  });
}

export async function setTemplateArchived(input: {
  orgId: string;
  actorId: string;
  templateId: string;
  archived: boolean;
}) {
  const tpl = await findTemplateForOrg(input.orgId, input.templateId);
  if (!tpl) {
    throw new AppError("NOT_FOUND", "Template not found.");
  }
  if (tpl.orgId !== input.orgId) {
    throw new AppError("FORBIDDEN", "Built-in templates cannot be archived.");
  }

  return setTemplateArchivedRecord(input);
}
