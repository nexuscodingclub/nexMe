import { z } from "zod";
import { handle } from "@/lib/errors/handle";
import { codeUpdateSchema } from "@/lib/validation/sessions";
import { assertSameOriginJsonRequest } from "@/server/auth/origin";
import { requireMember } from "@/server/auth/session";
import { updateCode } from "@/server/services/code-service";

const paramsSchema = z.object({ id: z.string().uuid("Invalid code ID.") });

export const PATCH = handle<{ params: Promise<{ id: string }> }>(
  async (request, context) => {
    assertSameOriginJsonRequest(request);
    const member = await requireMember();
    const { id } = paramsSchema.parse(await context.params);
    const input = codeUpdateSchema.parse(await request.json());
    const code = await updateCode({
      orgId: member.orgId,
      actorId: member.user.id,
      codeId: id,
      ...input,
    });
    return Response.json({ code });
  },
);
