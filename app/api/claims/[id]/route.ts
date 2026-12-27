import { z } from "zod";
import { handle } from "@/lib/errors/handle";
import { claimInputSchema } from "@/lib/validation/claims";
import { assertSameOriginJsonRequest } from "@/server/auth/origin";
import { requireUser } from "@/server/auth/session";
import { editAttendingClaim } from "@/server/services/claim-service";

const paramsSchema = z.object({ id: z.string().uuid("Invalid card ID.") });

export const PATCH = handle<{ params: Promise<{ id: string }> }>(
  async (request, context) => {
    assertSameOriginJsonRequest(request);
    const user = await requireUser();
    const { id } = paramsSchema.parse(await context.params);
    const details = claimInputSchema.parse(await request.json());

    const updated = await editAttendingClaim({
      claimId: id,
      userId: user.id,
      details,
    });

    return Response.json({
      claim: {
        id: updated.id,
        fullName: updated.fullName,
        branch: updated.branch,
        college: updated.college,
        year: updated.year,
        linkedinUrl: updated.linkedinUrl,
        verifyId: updated.verifyId,
        revoked: updated.revokedAt !== null,
      },
    });
  },
);
