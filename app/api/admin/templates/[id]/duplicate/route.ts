import { z } from "zod";
import { handle } from "@/lib/errors/handle";
import { assertSameOriginJsonRequest } from "@/server/auth/origin";
import { requireMember } from "@/server/auth/session";
import { duplicateTemplate } from "@/server/services/template-service";

const paramsSchema = z.object({ id: z.string().uuid("Invalid template ID.") });

export const POST = handle<{ params: Promise<{ id: string }> }>(
  async (request, context) => {
    assertSameOriginJsonRequest(request);
    const member = await requireMember();
    const { id } = paramsSchema.parse(await context.params);
    const created = await duplicateTemplate({
      orgId: member.orgId,
      actorId: member.user.id,
      templateId: id,
    });
    return Response.json(created, { status: 201 });
  },
);
