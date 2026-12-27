import { z } from "zod";
import { handle } from "@/lib/errors/handle";
import { assertSameOriginJsonRequest } from "@/server/auth/origin";
import { requireMember } from "@/server/auth/session";
import { updateClaimRevocation } from "@/server/services/admin-claims-service";

const paramsSchema = z.object({ id: z.string().uuid("Invalid claim ID.") });
const bodySchema = z.object({ revoked: z.boolean() });

export const PATCH = handle<{ params: Promise<{ id: string }> }>(
  async (request, context) => {
    assertSameOriginJsonRequest(request);
    const member = await requireMember();
    const { id } = paramsSchema.parse(await context.params);
    const { revoked } = bodySchema.parse(await request.json());

    const updated = await updateClaimRevocation({
      orgId: member.orgId,
      actorId: member.user.id,
      claimId: id,
      revoked,
    });

    return Response.json({
      claim: {
        id: updated.id,
        revoked: updated.revokedAt !== null,
      },
    });
  },
);
