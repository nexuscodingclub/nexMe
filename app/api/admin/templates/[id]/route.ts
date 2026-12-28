import { z } from "zod";
import { handle } from "@/lib/errors/handle";
import { archiveTemplateSchema } from "@/lib/validation/templates";
import { assertSameOriginJsonRequest } from "@/server/auth/origin";
import { requireMember } from "@/server/auth/session";
import { setTemplateArchived } from "@/server/services/template-service";

const paramsSchema = z.object({ id: z.string().uuid("Invalid template ID.") });

export const PATCH = handle<{ params: Promise<{ id: string }> }>(
  async (request, context) => {
    assertSameOriginJsonRequest(request);
    const member = await requireMember();
    const { id } = paramsSchema.parse(await context.params);
    const input = archiveTemplateSchema.parse(await request.json());

    const updated = await setTemplateArchived({
      orgId: member.orgId,
      actorId: member.user.id,
      templateId: id,
      archived: input.archived,
    });

    return Response.json({
      id: updated.id,
      archived: updated.archivedAt !== null,
    });
  },
);
