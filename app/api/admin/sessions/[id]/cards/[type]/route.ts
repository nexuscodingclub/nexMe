import { z } from "zod";
import { handle } from "@/lib/errors/handle";
import {
  assignCardTemplateSchema,
  cardTypeSchema,
} from "@/lib/validation/sessions";
import { assertSameOriginJsonRequest } from "@/server/auth/origin";
import { requireMember } from "@/server/auth/session";
import { assignSessionCardTemplate } from "@/server/services/session-service";

const paramsSchema = z.object({
  id: z.string().uuid("Invalid session ID."),
  type: cardTypeSchema,
});

export const PUT = handle<{ params: Promise<{ id: string; type: string }> }>(
  async (request, context) => {
    assertSameOriginJsonRequest(request);
    const member = await requireMember();
    const rawParams = await context.params;
    const { id, type } = paramsSchema.parse({
      id: rawParams.id,
      type: rawParams.type.toUpperCase(),
    });
    const input = assignCardTemplateSchema.parse(await request.json());
    const card = await assignSessionCardTemplate({
      orgId: member.orgId,
      sessionId: id,
      type,
      templateVersionId: input.templateVersionId,
    });
    return Response.json({ card });
  },
);
