import { z } from "zod";
import { handle } from "@/lib/errors/handle";
import { saveTemplateVersionSchema } from "@/lib/validation/templates";
import { assertSameOriginJsonRequest } from "@/server/auth/origin";
import { requireMember } from "@/server/auth/session";
import { saveTemplateNewVersion } from "@/server/services/template-service";

const paramsSchema = z.object({ id: z.string().uuid("Invalid template ID.") });

export const POST = handle<{ params: Promise<{ id: string }> }>(
  async (request, context) => {
    assertSameOriginJsonRequest(request);
    const member = await requireMember();
    const { id } = paramsSchema.parse(await context.params);
    const input = saveTemplateVersionSchema.parse(await request.json());

    const version = await saveTemplateNewVersion({
      orgId: member.orgId,
      actorId: member.user.id,
      templateId: id,
      layout: input.layout,
    });

    return Response.json({ version }, { status: 201 });
  },
);
