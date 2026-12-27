import { handle } from "@/lib/errors/handle";
import { claimInputSchema } from "@/lib/validation/claims";
import { requireClaimTicket } from "@/server/auth/claim-ticket";
import { assertSameOriginJsonRequest } from "@/server/auth/origin";
import { requireUser } from "@/server/auth/session";
import { claimCard } from "@/server/services/claim-service";

export const POST = handle(async (request) => {
  assertSameOriginJsonRequest(request);
  const user = await requireUser();
  const ticket = await requireClaimTicket();
  const details = claimInputSchema.parse(await request.json());

  const result = await claimCard({
    userId: user.id,
    userEmail: user.email,
    accessCodeId: ticket.accessCodeId,
    sessionCardId: ticket.sessionCardId,
    details,
  });

  return Response.json(
    {
      claim: {
        id: result.claim.id,
        fullName: result.claim.fullName,
        branch: result.claim.branch,
        college: result.claim.college,
        year: result.claim.year,
        linkedinUrl: result.claim.linkedinUrl,
        verifyId: result.claim.verifyId,
        revoked: result.claim.revokedAt !== null,
      },
      created: result.created,
    },
    { status: result.created ? 201 : 200 },
  );
});
