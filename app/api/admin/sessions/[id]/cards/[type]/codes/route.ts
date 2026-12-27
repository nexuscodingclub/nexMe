import { z } from "zod";
import { handle } from "@/lib/errors/handle";
import { cardTypeSchema, codeCreateSchema } from "@/lib/validation/sessions";
import { assertSameOriginJsonRequest } from "@/server/auth/origin";
import { requireMember } from "@/server/auth/session";
import { createCodeForCard } from "@/server/services/code-service";

const paramsSchema = z.object({
  id: z.string().uuid("Invalid session ID."),
  type: cardTypeSchema,
});

export const POST = handle<{ params: Promise<{ id: string; type: string }> }>(
  async (request, context) => {
    assertSameOriginJsonRequest(request);
    const member = await requireMember();
    const rawParams = await context.params;
    const { id, type } = paramsSchema.parse({
      id: rawParams.id,
      type: rawParams.type.toUpperCase(),
    });
    const input = codeCreateSchema.parse(await request.json());
    const code = await createCodeForCard({
      orgId: member.orgId,
      actorId: member.user.id,
      sessionId: id,
      type,
      opensAt: input.opensAt,
      closesAt: input.closesAt,
      maxClaims: input.maxClaims ?? null,
    });
    return Response.json({ code }, { status: 201 });
  },
);
